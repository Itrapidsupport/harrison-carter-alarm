# Harrison Carter Group - Smoke & CO Alarm Inspection and Tenant Acknowledgement

Static app (GitHub Pages, main:/) -> https://itrapidsupport.github.io/harrison-carter-alarm/  (noindex, robots Disallow)

- Second link next to the HCG inspection app (https://itrapidsupport.github.io/harrison-carter/). Look copied from that app (`base.css` = its globals.css tokens, buttons, fields, checks, signature pad styles); `app.css` = form colours from the HCG form PDF.
- Screens follow the HCG `HCG_Alarm_Acknowledgement.pdf` section by section: details grid, 01 alarm inventory (rows add/remove: location/floor, Type S/CO/C, Power B/H/HB, Test result Pass/Fail/Not tested, Replace by/expiry), 02 five checkboxes + deficiencies/responsible/target date, 03 the three acknowledgement paragraphs word for word, 04 four signature pads + dates.
- `app.js` builds the PDF with jsPDF (vendor/, 4.2.1) using the exact geometry of the form page (Helvetica, baselines, rules, colours, logo position 218.5,28 175x52). More than 6 alarms or a long deficiencies note -> page 2 (additional inventory).
- Logo `logo.png` = the image extracted from the form PDF at full resolution (736x212).
- Email: POST multipart to itrs-form-relay `/pm-inspection` (tenant slug `harrison-carter-alarm`). The relay mails ONE fixed address (nauman.khan@itrapidsupport.com); the app cannot choose a recipient. The relay needs ids like `MI-yymmdd-XXXX`, so its subject reads "Move-in report"; the attachment name is "HCG Alarm Acknowledgement - ...pdf".
- State: localStorage `hca.alarm.v1` (this device only).
- QA: ~/.hermes/cache/scratch/hca/qa.cjs <url> <out> <mock|real|none> [iphone,ipad,desktop] [webkit|chromium]; cmp.py renders + side-by-side vs the form page.
