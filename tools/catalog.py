"""Read the sheet export, check it, and list the images. Used by update.py; writes nothing.

What is read, what is required and what may be published are defined in schema.json.
"""
import csv, datetime, json, re
from pathlib import Path
import openpyxl

ROOT = Path(__file__).resolve().parent.parent
SCHEMA = json.loads((ROOT / "tools" / "schema.json").read_text(encoding="utf8"))
ID = re.compile(SCHEMA["id"]["pattern"])
IMAGE = re.compile(r"^(CHEM-\d{3,})(?:-(\d+))?\.webp$")


class Report:
    """Errors stop the update. Warnings and items for a person to look at do not."""
    def __init__(self, hide=False): self.errors, self.warnings, self.look, self.hide = [], [], [], hide  # hide: never print a suspected personal detail
    def add(self, level, text): {"error": self.errors, "warning": self.warnings, "look": self.look}[level].append(text)


def cell_text(c):
    v = c.value
    if v is None: return ""
    if isinstance(v, (datetime.date, datetime.datetime)): return v.strftime("%Y-%m-%d")
    if isinstance(v, float) and v.is_integer(): v = int(v)
    s = str(v).strip()
    m = re.fullmatch(r'=HYPERLINK\(\s*"[^"]*"\s*[,;]\s*"([^"]*)"\s*\)', s, re.I)  # a link formula: read the text it shows
    return m[1].strip() if m else s


def split_list(s, known):
    """Split on commas, but keep listed values that contain a comma (״כרומטוגרפיה (TLC, נייר, עמודה)״) whole."""
    known, out = sorted(known, key=len, reverse=True), []
    while s := s.lstrip(" ,;"):
        k = next((k for k in known if s.startswith(k) and (len(s) == len(k) or s[len(k)] in ",;")), None)
        if k: out.append(k); s = s[len(k):]; continue
        part, _, s = s.partition(",")
        if part.strip(): out.append(part.strip())
    return out


def convert(cell, f, lists, where, rep):
    t, kind = cell_text(cell), f["type"]
    if kind == "url":
        u = cell.hyperlink.target.strip() if cell.hyperlink and cell.hyperlink.target else t
        if re.match(r"https?://\S+$", u): return u
        if t: rep.add("warning", f"{where}: ב״{f['column']}״ אין קישור תקין")
        return ""
    if t == "" and f.get("required"): rep.add(f["required"], f"{where}: חסר ״{f['column']}״")
    if kind == "number": return int(t) if t.isdigit() else None
    if kind == "date":
        if not t: return ""
        try: return datetime.date.fromisoformat(t).isoformat()
        except ValueError: rep.add("error", f"{where}: ב״{f['column']}״ התאריך {t} אינו בפורמט YYYY-MM-DD"); return ""
    known = lists.get(f.get("values"), [])
    if kind in ("list", "ids"): vals = split_list(t, known)
    elif kind == "choice": vals = [t] if t else []
    else: return t
    if known:
        for v in vals:
            if v not in known: rep.add(f.get("unknown", "warning"), f"{where}: הערך ״{v}״ לא מופיע ברשימה של ״{f['values']}״")
    return vals if kind != "choice" else t


def read_rows(wb, part, lists, rep):
    spec = SCHEMA[part]
    if spec["sheet"] not in wb.sheetnames: rep.add("error", f"חסרה הלשונית ״{spec['sheet']}״"); return []
    ws = wb[spec["sheet"]]
    head = [cell_text(c) for c in ws[1]]
    by_col = {f["column"]: f for f in spec["fields"]}
    for h in head:
        if h and h not in by_col: rep.add("warning", f"העמודה ״{h}״ ב״{spec['sheet']}״ חדשה ולא מתפרסמת. כדי לפרסם אותה מוסיפים אותה ל־schema.json")
    for h in {h for h in head if h and head.count(h) > 1}: rep.add("error", f"העמודה ״{h}״ מופיעה פעמיים ב״{spec['sheet']}״")
    fields = [f for f in spec["fields"] if "key" in f]
    for f in fields:
        if f["column"] not in head: rep.add("error", f"חסרה העמודה ״{f['column']}״ ב״{spec['sheet']}״")
    fields = [f for f in fields if f["column"] in head]
    out = []
    for r in ws.iter_rows(min_row=2):
        if not any(cell_text(c) for c in r[:len(head)]): continue
        cells = dict(zip(head, r)); ident = cell_text(r[0]) or "ללא מזהה"
        where = ident if part == "experiments" else f"{ident}, מקורות שורה {r[0].row}"
        row = {}
        for f in fields:
            v = convert(cells[f["column"]], f, lists, where, rep)
            if v or not f.get("omit_empty"): row[f["key"]] = v
        row["_where"] = where; out.append(row)
    return out


PRIVATE = [("error", r"[\w.+-]+@[\w-]+\.[\w.]+", "כתובת מייל"), ("error", r"(?<![\d.])0\d{1,2}-?\d{7}(?!\d)", "מספר טלפון"),
           ("look", r"(?<![\d.])\d{9}(?!\d)", "מספר בן 9 ספרות"), ("look", r"פרופ[׳']|ד[״\"]ר ", "תואר ושם אדם"),
           ("look", r"תלמיד(?:ה|ים|ות)? בשם|ת\.?ז\.?\s*\d|שמות התלמידים", "ייתכן פרט מזהה של תלמיד")]


def check_private(where, text, rep):
    for level, pat, what in PRIVATE:
        m = re.search(pat, text)
        if m: rep.add(level, f"{where}: {what}" if rep.hide else f"{where}: {what} (״{text[max(0, m.start()-15):m.end()+20].strip()}״)")


def images(ids, rep):
    """Images belong to an experiment by file name: CHEM-039.webp, CHEM-039-2.webp"""
    credits, path = {}, ROOT / "images" / "credits.csv"
    if path.exists():
        for r in csv.DictReader(path.open(encoding="utf-8-sig")): credits[r["קובץ"].strip()] = {k: (v or "").strip() for k, v in r.items() if k}
    found = {}
    for p in sorted((ROOT / "images").iterdir()):
        if p.is_dir() or p.name in ("credits.csv",): continue
        m = IMAGE.match(p.name)
        if not m: rep.add("error", f"images/{p.name}: שם הקובץ אינו במבנה CHEM-039.webp או CHEM-039-2.webp"); continue
        if m[1] not in ids: rep.add("error", f"images/{p.name}: אין ניסוי {m[1]}"); continue
        if not (ROOT / "images" / "small" / p.name).exists(): rep.add("error", f"images/{p.name}: חסרה גרסה קטנה. מריצים את tools/images.py")
        c = credits.get(p.name)
        if not c or not c.get("מקור"): rep.add("warning", f"images/{p.name}: לא נרשם מקור ב־images/credits.csv")
        item = {"f": p.name}
        if c and c.get("קרדיט להצגה"): item["c"] = c["קרדיט להצגה"]
        found.setdefault(m[1], []).append((int(m[2] or 1), item))
    return {i: [x for _, x in sorted(v, key=lambda t: t[0])] for i, v in found.items()}


def load(xlsx, rep):
    wb = openpyxl.load_workbook(xlsx)
    lists, name = {}, SCHEMA["lists_sheet"]
    if name in wb.sheetnames:
        ws = wb[name]
        for col in ws.iter_cols():
            h = cell_text(col[0])
            if h: lists[h] = [t for t in map(cell_text, col[1:]) if t]
    else: rep.add("error", f"חסרה הלשונית ״{name}״")
    exps, srcs = read_rows(wb, "experiments", lists, rep), read_rows(wb, "sources", lists, rep)
    ids = [e.get("id") for e in exps]
    for i in ids:
        if not ID.match(i or ""): rep.add("error", f"מזהה לא תקין: ״{i}״")
    for i in sorted({i for i in ids if ids.count(i) > 1}): rep.add("error", f"המזהה {i} מופיע יותר מפעם אחת")
    by_id = {e["id"]: e for e in exps if e.get("id")}
    for e in exps:
        e["src"] = []
        for r in e.get("rel", []):
            if r not in by_id: rep.add("warning", f"{e['id']}: ניסוי קשור {r} לא קיים")
    for s in srcs:
        where, exp = s.pop("_where"), s.pop("exp", "")
        check_private(where, " ".join(str(s.get(k, "")) for k in ("d",)), rep)
        if exp in by_id: by_id[exp]["src"].append(s)
        else: rep.add("error", f"{where}: אין ניסוי {exp}")
    pics = images(set(by_id), rep)
    for e in exps:
        where = e.pop("_where")
        for k in ("name", "bg", "ex", "notes", "md", "ped", "what", "ctx", "kw"): check_private(where, e.get(k, ""), rep)
        if e["id"] in pics: e["imgs"] = pics[e["id"]]
    # Every list that a column uses is published in full. The intake form in the chem-sims repo reads them.
    public = {}
    for f in SCHEMA["experiments"]["fields"] + SCHEMA["sources"]["fields"]:
        name = f.get("values")
        if not name or name in public: continue
        public[name] = list(dict.fromkeys(lists.get(name, [])))
        if not public[name]: rep.add("warning", f"הרשימה ״{name}״ בלשונית ״{SCHEMA['lists_sheet']}״ חסרה או ריקה")
        for v in public[name]: check_private(f"רשימות, {name}", v, rep)
    return exps, public
