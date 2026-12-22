# Job Finder for macOS and Windows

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

## Create your profile

Upload a text-based PDF, DOCX, TXT or Markdown file. Correct the extracted name and contact fields and remove duplicate contact lines from the résumé body. You can also paste text.

![Example profile](images/profile.png)

Enter comma-separated job titles, cities and skills. Choose a remote option and a sponsorship preference. Click **Save and search**. The first scan can take several minutes.

## Review a job and apply

Job Finder keeps its Chrome data outside the repository in `~/Library/Application Support/Job Finder/Chrome` on macOS or `%LOCALAPPDATA%\Job Finder\Chrome` on Windows. Sign in directly on the employer site the first time. Sites can still require verification or expire sessions. Only open one application at a time. Close both helper windows before starting another application. This profile is shared by installations under the same OS user. Keep it private. To reset it, close the helper and rename only that Chrome folder.

![Example dashboard](images/dashboard.png)

1. Choose a role and check the employer’s requirements. Past H-1B filings do not guarantee sponsorship.
2. Preview the tailored PDF. Edit the cover letter draft before clicking **Prepare application**.
3. Open the application form in Chrome. In **Review application**, refresh the list, select the employer page and choose what to attach. Click **Fill empty fields**. Sites may save entries immediately.
4. Check every answer and attachment on the employer page. Return to **Review application** and click **Approve and submit this application** once if shown. Otherwise submit manually. The helper never retries. Check for confirmation before trying again. Keep the confirmation open and check **Applied**. If detection fails, choose **Mark applied** and attach the files used.

For Himalayas, click **Open Himalayas** in your regular browser. Click Apply now, copy the employer URL, and enter it through **Track employer form**.

## Application autofill

Open **Profile & search → Application autofill answers**. Enter the exact option text and leave unwanted fields blank. Answers are stored in the local profile and are visible to anyone with access to your dashboard.

The helper recognizes matching questions on Greenhouse, Ashby and Lever. It also tries standard form controls on supported SmartRecruiters, Workday and Amazon recruiting pages. For job aggregators, select the employer form after following the listing. Login, verification and custom controls can require manual input.

Set current and future sponsorship separately for employers that ask two questions. A combined answer does not populate those fields. Similarly, general veteran status and protected veteran status have separate answers. Questions about authorization without sponsorship are left blank.

In **Review application**, choose the employer form. Select **Include my saved voluntary self-identification answers** only if you want them entered. For Twilio, read the policies on the employer page and select each acknowledgment you can confirm. Click **Fill empty fields**, then verify the selections, location and validation messages. Unrecognized questions and existing selections stay manual. These choices do not submit the application.

## Troubleshooting

If the dashboard does not load, run `.\open.cmd` on Windows or `./open.command` on macOS from the project folder. Check `local/errors.log` if startup fails. Stop before moving the folder and run setup again in its new location. Unfinished browser forms may disappear at shutdown. Keep the local folder private.
