# Job Finder for macOS and Windows

[Illustrated Quick Start](docs/Quick-Start.md) · [PDF guide](docs/Quick-Start.pdf)

## Install on Windows 10 or 11

Open PowerShell or Command Prompt. With WinGet installed, run these commands for any missing tools. Skip Git if using a ZIP.

```powershell
winget install -e --id Python.Python.3.12
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id Google.Chrome
winget install -e --id Git.Git
```

Close and reopen the terminal. Check for Python 3.11+, Node.js 22+, npm and Windows curl.

```powershell
py -3 --version
node --version
npm.cmd --version
curl.exe --version
```

For a new install with Git, run

```powershell
git clone https://github.com/deepakmadisetty/job-finder.git
cd job-finder
.\setup.cmd
```

For a ZIP, extract it to a permanent local folder first. Open that folder in File Explorer and double-click **setup.cmd**. Setup installs dependencies, starts Job Finder in the background and opens [the dashboard](http://127.0.0.1:8743/). Use one installation per Windows account.

After a restart, sign in and open the dashboard. Windows may delay startup. Scans run at login and every six hours while awake. Closing the tab leaves searches running. From the project folder run `.\open.cmd` to open or re-enable startup and `.\stop.cmd` to stop searches and disable startup. You can also double-click these files. Stop before moving the app, then rerun setup in its new folder.

## Install on macOS

Use Terminal. Check for Apple’s command line tools first. If the installer opens, finish it before continuing.

```sh
xcode-select -p || xcode-select --install
```

If you don’t have [Homebrew](https://brew.sh/), install it and follow its printed **Next steps** to add `brew` to your shell.

```sh
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

Install [Python](https://formulae.brew.sh/formula/python), [Node.js with npm](https://formulae.brew.sh/formula/node) and [Chrome](https://formulae.brew.sh/cask/google-chrome). Skip the Chrome command if you already have it.

```sh
brew install python node
brew install --cask google-chrome
python3 --version
node --version
npm --version
```

Check for Python 3.11+ and Node.js 22+. If Terminal still finds an older Python, run `export PATH="$(brew --prefix)/bin:$PATH"` and check again.

New install with Git

```sh
git clone https://github.com/deepakmadisetty/job-finder.git
cd job-finder
./setup.command
```

If you downloaded a ZIP instead, unzip it in a permanent folder. Type `cd ` with a trailing space, drag the folder into Terminal and press Return. Run `./setup.command` there. If the ZIP lost its executable permissions, run `chmod +x setup.command open.command stop.command` first. Setup installs the Python and JavaScript packages and opens [Job Finder](http://127.0.0.1:8743/).

From the project folder, use `./open.command` to open or re-enable the app and `./stop.command` to stop it and disable automatic startup. You can also double-click the launchers in Finder. After restarting your Mac, sign in and open the dashboard. Scans run at login and every six hours while awake.

## Change your base résumé

In **Profile & search**, import the new résumé, check the extracted text and contact details, then click **Save and search**. The app uses the saved text in `local/profile.json` for future PDFs. It creates a new layout. Archived résumés and letters in `local/documents/` belong to past applications and stay unchanged.

## First search

Use one installation per user account. Each folder has one local profile and tracker.

1. Open http://127.0.0.1:8743/ and choose **Profile & search** if the setup form is closed. Upload a text-based PDF, DOCX, Markdown or text file, or paste résumé text. Check the extracted contact fields. Remove duplicate name and contact lines from the résumé body.
2. Add comma-separated job title phrases, locations and skills. For example, use **Marketing Manager, Content Strategist**, **Chicago, Evanston**, and **SEO, Analytics**. Use a blank location and US remote for remote-only results. Remote anywhere includes jobs with regional restrictions. Check each posting.
3. Add a verified accomplishment for cover letters and choose a sponsorship filter. Click **Save and search**. The first scan may take several minutes. Reopen Profile & search to adjust criteria.

The app formats a fresh PDF from the reviewed text, with the target title and overlapping skills. Original formatting, images and tables are not preserved. Scanned images need transcription first. Review the PDF before attaching it.

## Project layout

| Directory | Contents |
| --- | --- |
| src/ | Job search, screening, profiles, PDFs and tracking |
| web/ | Dashboard and profile editor |
| browser/ | Chrome application helper and confirmation detection |
| config/ | Employer and feed settings |
| data/ | Public employer filing history |
| scripts/ | Login service and data maintenance |
| tests/ | Python and browser tests |
| docs/ | Quick Start and screenshots |
| local/ | Personal data generated on this computer and excluded from Git |

Run Python tests from the project root with `PYTHONPATH=src .venv/bin/python -m unittest discover -s tests`. In Windows PowerShell, run `$env:PYTHONPATH="src"` then `.\.venv\Scripts\python.exe -m unittest discover -s tests`. Run the Chrome helper checks with `node tests/test_panel.cjs`, `node tests/test_review.cjs` and `node tests/test_monitor.cjs`.

## Local data and search coverage

The local/ folder contains the profile, search results, history and archived documents. Keep it private. The dashboard is accessible to other local users on this computer. Share a clean source archive only. Cover letter edits stay in that browser. Public feeds receive search terms where applicable. Files and contact details are entered into external forms only during application preparation.

The employer boards in config/settings.json lean toward technology companies. Add board identifiers to change coverage. Matching uses title phrases and location labels and ranks matching skills. Regional coverage varies. Himalayas queries up to six target phrases and Amazon up to three, with two pages per phrase. SmartRecruiters checks up to 1,000 listings per employer. US remote mode limits these searches on Himalayas and SmartRecruiters to the US. Hacker News uses recent structured hiring posts.

For Himalayas, use Open Himalayas in your ordinary browser, follow Apply now, and paste the public employer form URL into Track employer form.

Select Sponsorship signals to prioritize visa evidence. Use the drop-down to switch to explicit H-1B offers, general visa offers, conditional or transfer wording, or historical employer signals. Unknown and restriction rows are available separately or via All listings. These filters apply only to the Inbox. Your profile sets the initial filter. The listing source filter includes alternate copies. Company and role terms, location, dates, and source filters also apply to other tabs.

Screening uses rules on listing text and approximate normalized employer names. It can miss disqualifying language and confuse similarly named companies. Restrictions take priority over general employer history. A historical record is not a promise of sponsorship, visa approval or evidence that the team accepts transfers. Verify the job's location and sponsorship before applying.

The local data/history.json snapshot comes from the four FY2026 LCA Disclosure Data files at https://www.dol.gov/agencies/eta/foreign-labor/performance . It counts distinct case numbers where CASE_STATUS is Certified, VISA_CLASS is H-1B and SOC_CODE begins with 15-. These are computer and mathematical occupations across the US. The data is a fixed snapshot independent of job refreshes. To rebuild it, download the four FY2026 workbooks and run python3 scripts/build_history.py q1.xlsx q2.xlsx q3.xlsx q4.xlsx in this folder. Update the year labels in web/app.js and verify the schema before using a different fiscal year.

Duplicates are grouped on each scan using canonical links, matching descriptions or substantial text overlap for similar openings at a normalized employer. Distinct requisitions can share the same text. Open Other listings for this role to inspect alternate links. Tracker status takes precedence when selecting the visible copy. Previously tracked records are retained, including inactive jobs. A repost with substantially different text may still reappear.

Public source documentation and terms
- https://github.com/lever/postings-api
- https://developers.smartrecruiters.com/docs/posting-api
- https://hn.algolia.com/api
- https://himalayas.app/docs/remote-jobs-api
- https://github.com/remotive-com/remote-jobs-api

## Tailoring and application review

Select a job and preview its tailored PDF. The PDF includes your reviewed résumé text, the target title and matching skills. The header link still opens the general résumé. Edit the cover letter before using Prepare application. The helper takes a snapshot of the letter when launched.

Prepare opens a dedicated persistent Chrome profile and a separate review window. Navigate to the application in the employer window. Refresh the form list in Review application, choose the exact HTTPS page or supported embedded form, and verify its address. Choose optional PDF attachment or cover letter text, then Fill empty fields. Sites can autosave and upload immediately. Repeat for later pages. Review every field and attachment on the employer page. Return to **Review application** and click **Approve and submit this application** once, or submit manually on the employer site. Approval is available after filling when the helper recognizes a single final application button on a supported form. It never retries. Check for confirmation before taking further action. Close both windows after finishing. The helper does not use the regular Chrome profile. Custom widgets, redirects, sign-in, verification challenges, and unclear fields may require manual entry.


Job Finder keeps its Chrome data outside the repository in `~/Library/Application Support/Job Finder/Chrome` on macOS or `%LOCALAPPDATA%\Job Finder\Chrome` on Windows. Sign in directly on the employer site the first time. Sites can still require verification or expire sessions. Only open one application at a time. Close both helper windows before starting another application. This profile is shared by installations under the same OS user. Keep it private. To reset it, close the helper and rename only that Chrome folder.

## Application autofill

Open **Profile & search → Application autofill answers**. Enter the exact option text and leave unwanted fields blank. Answers are stored in the local profile and are visible to anyone with access to your dashboard.

The helper recognizes matching questions on Greenhouse, Ashby and Lever. It also tries standard form controls on supported SmartRecruiters, Workday and Amazon recruiting pages. For job aggregators, select the employer form after following the listing. Login, verification and custom controls can require manual input.

Set current and future sponsorship separately for employers that ask two questions. A combined answer does not populate those fields. Similarly, general veteran status and protected veteran status have separate answers. Questions about authorization without sponsorship are left blank.

In **Review application**, choose the employer form. Select **Include my saved voluntary self-identification answers** only if you want them entered. For Twilio, read the policies on the employer page and select each acknowledgment you can confirm. Click **Fill empty fields**, then verify the selections, location and validation messages. Unrecognized questions and existing selections stay manual. These choices do not submit the application.

## Application tracker

Refresh Job Finder after an update. Use Prepare application to open a dedicated session. The helper watches the job page or the frame selected with Fill empty fields. It looks for a submission action followed within two minutes by recognized English confirmation text. It cannot track a separate browser session, emails or every redirect. Check Applied after submitting. Use Undo application under History and documents to correct a false detection.

The helper keeps copies of the résumé and cover letter it fills and samples recognized document fields while the form is open. Sites may clear inputs or replace a file after upload. Verify archived documents under Applied. Use Archive files used to add the actual files if missing or changed. For external applications choose your files before Mark applied. PDF, DOC, DOCX and TXT files up to 8 MB each are supported. Records are local in local/states.json and local/documents. Edits to the draft do not change archived files. Local users who can access the dashboard can also read archives.

Daily history uses your computer’s local date at detection or manual entry. Applied includes later stages. Update Interview, Offer and Rejected manually. In-app reminders appear seven calendar days after applying until you mark a follow-up or change the stage. No emails are sent. The tracker checks for changes every ten seconds while visible.
