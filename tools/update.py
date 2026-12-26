"""Update the site from a sheet export, in one command:

    python tools/update.py sheet.xlsx [--date D.M.YYYY] [--check]

Loads the data, checks it, keeps only the public fields, and replaces data/experiments.js.
If there is an error nothing changes. --check only reports.
If the data is the same as on the site nothing changes, not even the date.
--auto is for the GitHub workflow, whose log is public: it never prints a suspected personal detail, and any such
detail stops the update, because no person reads the report. Uploading to GitHub is a separate step (see README.md).
"""
import argparse, datetime, json, os, re, sys
from catalog import ROOT, Report, load

OUT = ROOT / "data" / "experiments.js"
sys.stdout.reconfigure(encoding="utf8")


def current():
    if not OUT.exists(): return []
    lines = OUT.read_text(encoding="utf8").split("experiments:[\n", 1)[1].rsplit("\n]};", 1)[0]
    return json.loads("[" + lines + "]")


def show(title, items):
    if items: print(f"\n{title} ({len(items)}):"); [print("  -", x) for x in items]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("sheet"); ap.add_argument("--date"); ap.add_argument("--check", action="store_true"); ap.add_argument("--auto", action="store_true")
    a = ap.parse_args()
    t = datetime.date.today(); date = a.date or f"{t.day}.{t.month}.{t.year}"
    if not re.fullmatch(r"\d{1,2}\.\d{1,2}\.\d{4}", date): sys.exit("התאריך צריך להיות במבנה 24.12.2026")
    rep = Report(hide=a.auto); exps, lists = load(a.sheet, rep); old = {e["id"]: e for e in current()}
    if old and len(exps) < 0.9 * len(old): rep.add("error", f"בגיליון {len(exps)} ניסויים, ובאתר {len(old)}. ייתכן שהקובץ חלקי")
    new = {e["id"]: e for e in exps}
    print(f"{len(exps)} ניסויים, {sum(len(e['src']) for e in exps)} מקורות, {sum(len(e.get('imgs', [])) for e in exps)} תמונות")
    if old:
        show("נוספו", [i for i in new if i not in old]); show("הוסרו", [i for i in old if i not in new])
        show("השתנו", [f"{i}: " + ", ".join(k for k in sorted(set(new[i]) | set(old[i])) if new[i].get(k) != old[i].get(k)) for i in new if i in old and new[i] != old[i]])
    show("שגיאות", rep.errors); show("אזהרות", rep.warnings); show("לבדיקת אדם (פרטיות)", rep.look)
    if a.auto and rep.look: print("\nהאתר לא עודכן: יש טקסט שאדם צריך לקרוא לפני פרסום."); sys.exit(1)
    if rep.errors: print("\nהאתר לא עודכן. מתקנים את השגיאות ומריצים שוב."); sys.exit(1)
    if a.check: print("\nבדיקה בלבד. האתר לא השתנה."); return
    dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    text = "// Generated from the sheet by tools/update.py. Do not edit by hand.\nwindow.CATALOG={\ndate:%s,\nchapters:%s,\nlists:%s,\nexperiments:[\n%s\n]};\n" % (dump(date), dump(lists.get("פרק לימוד", [])), dump(lists), ",\n".join(map(dump, exps)))
    body = lambda s: s.split("\nchapters:", 1)[-1]
    if OUT.exists() and body(OUT.read_text(encoding="utf8")) == body(text): print("\nאין שינוי. האתר כבר מעודכן."); return
    OUT.parent.mkdir(exist_ok=True); tmp = OUT.with_suffix(".tmp"); tmp.write_text(text, encoding="utf8"); os.replace(tmp, OUT)
    print("\nקובץ הנתונים עודכן. בודקים את האתר במחשב, ורק אז מעלים לגיטהב.")


if __name__ == "__main__": main()
