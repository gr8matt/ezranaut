# Ezranaut

Every folder here is a planet on the website.

## Add a planet
1. Put everything for the project in **one folder** with a short name, like `minecraft`.
   The main page inside it should be called `index.html`.
2. Open the upload page: https://github.com/gr8matt/ezranaut/upload/main
3. Drag **the whole folder** onto the page. Wait for the files to finish loading.
4. Click the green **Commit changes** button.
5. Wait a few minutes, then look at https://ezranaut.com

## Change a planet
Do the same thing again with the same folder name. New files replace the old ones.

## Before you upload
This website and these files are public, and old versions are kept. Please check there is no:
- last name, photo, birthday, school, or town
- email address, phone number, password, or game username

## If something goes wrong
- **No new planet?** The folder may be missing its `index.html`. Check the name and try again.
- **Too many files?** GitHub takes up to 100 at a time.
- **Anything else?** Don't worry, old versions are saved. Ask the person who set this up.

## For the person who set this up
- Preview: `python3 build.py && python3 -m http.server -d _site`
- Homepage: `vi _home/index.html`, `vi _home/home.css`
- Planet colours: `vi _home/home.js` (the `LOOKS` list)
