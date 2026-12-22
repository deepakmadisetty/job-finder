# Job Finder for macOS

## First run

Use one installation per person on a separate Mac or macOS account. The app stores one profile and a shared application history per folder. It has no user login or account isolation.

1. Install Python 3.11 or newer, Node.js 22 or newer with npm, Google Chrome, and Apple's command line tools. Unzip the project in a permanent folder on your Mac.
2. In Terminal, change into that folder and run `zsh "Setup Job Finder.command"`. This creates a local Python environment, installs the PDF tools and Playwright, and starts the login service. No Codex installation or API key is required.
3. Open http://127.0.0.1:8743/ and choose **Profile & search** if the setup form is closed. Upload a text-based PDF, DOCX, Markdown or text file, or paste résumé text. Check the extracted contact fields. Remove duplicate name and contact lines from the résumé body.
4. Add comma-separated job title phrases, locations and skills. For example, use **Marketing Manager, Content Strategist**, **Chicago, Evanston**, and **SEO, Analytics**. Use a blank location and US remote for remote-only results. Remote anywhere includes jobs with regional restrictions. Check each posting.
5. Add a verified accomplishment for cover letters and choose a sponsorship filter. Click **Save and search**. The first scan may take several minutes. Reopen Profile & search to adjust criteria.

The app formats a fresh PDF from the reviewed text, with the target title and overlapping skills. Original formatting, images and tables are not preserved. Scanned images need transcription first. Review the PDF before attaching it.

The Mac runs a search at login and every six hours while awake. Double-click **Open Job Finder.command** to reopen the dashboard or restore the service after **Stop Job Finder.command**. Close the dashboard to leave searches running. Keep the project in place while installed.

## Local data and search coverage

The local/ folder contains the profile, search results, history and archived documents. Keep it private. The dashboard is accessible to other local users on this computer. Share a clean source archive only. Cover letter edits stay in that browser. Public feeds receive search terms where applicable. Files and contact details are entered into external forms only during application preparation.

The employer boards in settings.json lean toward technology companies. Add board identifiers to change coverage. Matching uses title phrases and location labels and ranks matching skills. Regional coverage varies. Himalayas queries up to six target phrases and Amazon up to three, with two pages per phrase. SmartRecruiters checks up to 1,000 listings per employer. US remote mode limits these searches on Himalayas and SmartRecruiters to the US. Hacker News uses recent structured hiring posts.

For Himalayas, use Open Himalayas in your ordinary browser, follow Apply now, and paste the public employer form URL into Track employer form.

Sponsorship signals is the default inbox. Use the drop-down to switch to explicit H-1B offers, general visa offers, conditional or transfer wording, or historical employer signals. Unknown and restriction rows are available separately or via All listings. These filters apply only to the Inbox. The filter defaults on each page load. The listing source filter includes alternate copies. Company and role terms, location, dates, and source filters also apply to other tabs.

Screening uses rules on listing text and approximate normalized employer names. It can miss disqualifying language and confuse similarly named companies. Restrictions take priority over general employer history. A historical record is not a promise of sponsorship, visa approval or evidence that the team accepts transfers. Verify the job's location and sponsorship before applying.

The local history.json snapshot comes from the four FY2026 LCA Disclosure Data files at https://www.dol.gov/agencies/eta/foreign-labor/performance . It counts distinct case numbers where CASE_STATUS is Certified, VISA_CLASS is H-1B and SOC_CODE begins with 15-. These are computer and mathematical occupations across the US. The data is a fixed snapshot independent of job refreshes. To rebuild it, download the four FY2026 workbooks and run python3 build_history.py q1.xlsx q2.xlsx q3.xlsx q4.xlsx in this folder. Update the year labels in app.js and verify the schema before using a different fiscal year.

Duplicates are grouped on each scan using canonical links, matching descriptions or substantial text overlap for similar openings at a normalized employer. Distinct requisitions can share the same text. Open Other listings for this role to inspect alternate links. Tracker status takes precedence when selecting the visible copy. Previously tracked records are retained, including inactive jobs. A repost with substantially different text may still reappear.

Public source documentation and terms
- https://github.com/lever/postings-api
- https://developers.smartrecruiters.com/docs/posting-api
- https://hn.algolia.com/api
- https://himalayas.app/docs/remote-jobs-api
- https://github.com/remotive-com/remote-jobs-api

## Tailoring and application review

Select a job and preview its tailored PDF. The role and description determine the focus, summary, skill order and order of PROS accomplishments, using only the existing résumé. The header link still opens the general résumé. Edit the cover letter before using Prepare application. The helper takes a snapshot of the letter when launched.

Prepare opens a temporary Chrome session and a separate review window. Navigate to the application in the employer window. Refresh the form list in Review application, choose the exact HTTPS page or supported embedded form, and verify its address. Choose optional PDF attachment or cover letter text, then Fill empty fields. Sites can autosave and upload immediately. Repeat for later pages. Check all answers and submit manually on the employer site. Close both windows after finishing. The helper does not use the regular Chrome profile. Custom widgets, redirects, sign-in, verification challenges, and unclear fields may require manual entry.


## Application tracker

Refresh Job Finder after an update. Use Prepare application to open a dedicated session. The helper watches the job page or the frame selected with Fill empty fields. It looks for a submission action followed within two minutes by recognized English confirmation text. It cannot track a separate browser session, emails or every redirect. Check Applied after submitting. Use Undo application under History and documents to correct a false detection.

The helper keeps copies of the résumé and cover letter it fills and samples recognized document fields while the form is open. Sites may clear inputs or replace a file after upload. Verify archived documents under Applied. Use Archive files used to add the actual files if missing or changed. For external applications choose your files before Mark applied. PDF, DOC, DOCX and TXT files up to 8 MB each are supported. Records are local in local/states.json and local/documents. Edits to the draft do not change archived files. Local users who can access the dashboard can also read archives.

Daily history uses the Mac’s local date at detection or manual entry. Applied includes later stages. Update Interview, Offer and Rejected manually. In-app reminders appear seven calendar days after applying until you mark a follow-up or change the stage. No emails are sent. The tracker checks for changes every ten seconds while visible.
