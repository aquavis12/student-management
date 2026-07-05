# 🎓 Student Manager — AWS Static Demo

A simple, fully static **student records** app (HTML + CSS + vanilla JS + Highcharts).
No backend, no build step. All data persists in the browser via `localStorage`. Perfect
for demoing **AWS S3 static website hosting** and **AWS Amplify Hosting**.

## Features
- 📊 **Stats dashboard** — total students, average grade, average attendance, top performer
- ➕ **Add / ✏️ Edit / 🗑️ Delete** students (full CRUD)
- 🔍 **Live search** by name, ID, or course
- ↕️ **Sortable columns** (click any header)
- 🎨 **Grade badges** with letter grades (A–F) and color coding
- 👁️ **Student detail page** — click a name (or the 👁️ icon) for a profile with a **grade-history chart** (Highcharts)
- 🌙 **Dark mode** toggle (preference persists; chart re-themes live)
- Seeded with 5 sample students on first load

## Files
```
student-app/
├── index.html    # Dashboard + student table + add/edit modal
├── student.html  # Per-student detail + grade-history chart
├── error.html    # 404 page (S3 error document)
├── styles.css    # Styling incl. dark theme
├── app.js        # Shared logic: CRUD, search, sort, stats, theme
├── student.js    # Detail page + Highcharts grade chart
└── amplify.yml   # Amplify build spec
```

> The chart loads Highcharts from the jsDelivr CDN, so it works both locally and once
> deployed to S3/Amplify — no bundling needed.

## Try it locally
```bash
cd student-app
python -m http.server 8000
# visit http://localhost:8000
```

---

## Deploy to AWS S3
```bash
aws s3 mb s3://student-manager-demo-<suffix> --region ap-south-1
aws s3 website s3://student-manager-demo-<suffix>/ --index-document index.html --error-document error.html
aws s3 sync . s3://student-manager-demo-<suffix>/ --exclude "README.md" --exclude "amplify.yml"
```
Then disable "Block Public Access" and apply a public-read bucket policy, and open:
```
http://student-manager-demo-<suffix>.s3-website.ap-south-1.amazonaws.com
```

## Deploy to AWS Amplify
- **Drag-and-drop:** Amplify Console → Deploy without Git → drag a zip of this folder → live HTTPS URL.
- **Git-based:** connect the repo; Amplify auto-detects a static site (`amplify.yml` = no build step) and redeploys on every push.
