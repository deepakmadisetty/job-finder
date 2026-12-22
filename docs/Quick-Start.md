# Job Finder for Mac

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

## Create your profile

Upload a text-based PDF, DOCX, TXT or Markdown file. Correct the extracted name and contact fields and remove duplicate contact lines from the résumé body. You can also paste text.

![Example profile](images/profile.png)

Enter comma-separated job titles, cities and skills. Choose a remote option and a sponsorship preference. Click **Save and search**. The first scan can take several minutes.

## Review a job and apply

![Example dashboard](images/dashboard.png)

1. Choose a role and check the employer’s requirements. Past H-1B filings do not guarantee sponsorship.
2. Preview the tailored PDF. Edit the cover letter draft before clicking **Prepare application**.
3. Open the application form in Chrome. In **Review application**, refresh the list, select the employer page and choose what to attach. Click **Fill empty fields**. Sites may save entries immediately.
4. Check every answer and submit yourself. Keep the confirmation open and check **Applied**. If detection fails, choose **Mark applied** and attach the files used.

For Himalayas, click **Open Himalayas** in your regular browser. Click Apply now, copy the employer URL, and enter it through **Track employer form**.

## Troubleshooting

If the dashboard does not load, run `./open.command` from the project folder. Check `local/errors.log` if startup fails. Stop before moving the folder and run setup again in its new location. Unfinished browser forms may disappear at shutdown. Keep the local folder private.
