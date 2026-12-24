# Gargee Pawar — portfolio (GitHub Pages + Google Sheets)

## Set up
1. Create a Google Sheet > Extensions > Apps Script. Paste `google-apps-script/Code.gs`, save, run `setup`.
2. In the sheet, open the **Projects** tab, then File > Import > Upload `projects.csv` > **Replace current sheet**.
3. Apps Script: Deploy > New deployment > Web app. Execute as **Me**, access **Anyone**. Copy the `/exec` address.
4. Put it in `config.js` as `scriptUrl`.
5. Upload all files to the top level of the repository, then Settings > Pages > Deploy from a branch.

## Admin = your Google Sheet
Add, edit or delete rows in **Projects**. `slug` is a unique short name such as `my-theme`.
Messages arrive in **Enquiries**. Turn on 2-Step Verification for your Google account and do not share the sheet.
`products.json` is only a backup shown if the sheet cannot be reached. It is public, as is everything in the repository, so never put documentation or passwords in it.

After editing Code.gs: Deploy > Manage deployments > Edit > New version.

## Styling
`style.css` is built with Tailwind 3.4.17. Utility classes are in the HTML and `app.js`; after adding new ones, rebuild the CSS with the Tailwind CLI. `tailwind-input.css` is the source.
