# NightmareCamp

לוח טקטי ומדריך FC 27 לשחקני הקבוצה. אתר סטטי ב-Firebase, במסלול החינמי (Spark).

- מנהל נכנס עם חשבון Google.
- שחקן נכנס פעם אחת עם קוד שהמנהל שולח בוואטסאפ, בוחר סיסמה, ומאז נכנס עם טלפון וסיסמה.
- אתר הבדיקה והאתר הראשי שומרים נתונים בנפרד.

## הקמה ראשונה (Google Cloud Shell)

```bash
bash setup.sh PROJECT_ID GMAIL_OF_MANAGER
```

## פריסה

```bash
cd ~/team-sync && git pull
npx firebase-tools@16 deploy --only hosting:test   # קודם לאתר הבדיקה
npx firebase-tools@16 deploy --only hosting:live   # רק אחרי אישור
```

אחרי שינוי ב-`firestore.rules.template` מריצים שוב את `setup.sh`.

## מהירות טעינה

- `public/` הוא קוד המקור. לפני כל פריסה Firebase מריץ את `tools/build.mjs`, שבונה את `dist/` ומעלה אותה: גופנים מהאתר עצמו, CSS קטן בתוך הדף, ו-`?v=` לכל קובץ כדי שהדפדפן ישמור אותו שנה.
- `public/app/fb.js` נבנה אוטומטית. לא עורכים אותו: עורכים את `tools/fb.src.js` ומריצים `bash tools/build-fb.sh`.
- הדף לא מופיע בגוגל בכוונה (`noindex`), כי האתר סגור לשחקני הקבוצה.
