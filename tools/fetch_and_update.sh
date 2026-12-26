#!/usr/bin/env bash
# Download the sheet and run the update. Used by the GitHub workflow. Writes the report to $REPORT.
set -u
f="$(mktemp -d)/sheet.xlsx"
if ! curl -sSL --fail --max-time 120 -o "$f" "https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=xlsx" 2>/dev/null \
   || [ "$(head -c2 "$f")" != "PK" ]; then
  echo "לא הצלחתי להוריד את הגיליון. בודקים שהוא פתוח לצפייה לכל מי שיש לו הקישור, ושהמזהה שמור ב־SHEET_ID." | tee "$REPORT"
  exit 1
fi
python tools/update.py "$f" --auto 2>&1 | tee "$REPORT"
exit "${PIPESTATUS[0]}"
