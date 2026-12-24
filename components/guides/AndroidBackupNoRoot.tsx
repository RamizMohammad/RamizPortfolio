import Link from "next/link";
import { A, C, Code, H2, List, Note, P, Table, type Section } from "./parts";

export const sections: Section[] = [
  { id: "what-you-can-copy", label: "What you can copy" },
  { id: "adb-backup", label: "What happened to adb backup" },
  { id: "set-up", label: "Set up USB debugging" },
  { id: "by-hand", label: "Back up by hand with ADB" },
  { id: "export-first", label: "Export these yourself" },
  { id: "snapy", label: "Do it all with Snapy" },
  { id: "restore", label: "Restore in this order" },
];

export default function AndroidBackupNoRoot() {
  return (
    <>
      <P>
        You can copy your files, your apps, their permissions and your settings from a normal Android phone to a PC over USB, without root. You can&rsquo;t copy what&rsquo;s inside most apps: logins, chats and app databases. For those you need Google&rsquo;s cloud backup and each app&rsquo;s own export.
      </P>
      <P>
        Many older guides tell you to run <C>adb backup</C> and don&rsquo;t mention that it no longer saves app data on recent phones. This guide shows where the line is today, what to do by hand, and how <Link href="/shipyard/snapy" className="link">Snapy</Link>, my free tool for this, does it in one go.
      </P>

      <H2 id="what-you-can-copy">What you can copy</H2>
      <Table
        caption="What a PC can copy from an Android phone without root"
        head={["What", "Without root?", "Note"]}
        rows={[
          ["Photos, videos, downloads", "Yes", "Everything on internal storage"],
          ["Installed apps (APK files)", "Yes", "Including apps split into several files"],
          ["App permissions and default apps", "Yes", "Can be granted again after a reset"],
          ["System settings", "Yes", "Only put back the safe ones"],
          ["SMS, call log, calendar", "Usually", "Some phone makers block it"],
          ["Wi-Fi networks", "Names only", "Passwords need root"],
          ["Home screen layout", "As screenshots", "You rebuild it by hand"],
          ["App logins, chats, databases", "No", "Cloud backup or the app’s own export"],
        ]}
      />

      <H2 id="adb-backup">What happened to adb backup</H2>
      <P>
        <C>adb backup</C> used to save app data to a file on your PC. Since Android 12, it leaves out the data of any app that targets Android 12 or later, and by now that is nearly every app you use. The command still runs and still writes a file, but there is little or nothing in it. Google describes the change in <A href="https://developer.android.com/about/versions/12/backup-restore">its Android 12 notes</A>.
      </P>
      <Note>
        <strong>Never wipe a phone because a backup file exists.</strong> Open it, look at its size and check that what you need is in there.
      </Note>

      <H2 id="set-up">Set up USB debugging</H2>
      <List
        items={[
          <>
            On the PC, download Google&rsquo;s <A href="https://developer.android.com/tools/releases/platform-tools">platform-tools</A> and unzip them. That folder holds <C>adb</C>.
          </>,
          <>On the phone, open Settings, then About phone, and tap Build number seven times. This turns on Developer options.</>,
          <>In Developer options, turn on USB debugging.</>,
          <>Plug the phone in, set USB to File transfer, and accept the prompt on the phone&rsquo;s screen.</>,
        ]}
      />
      <Code label="Check that the PC sees the phone" code="adb devices" />

      <H2 id="by-hand">Back up by hand with ADB</H2>
      <P>Copy all the files on internal storage, keeping their dates:</P>
      <Code label="Files" code="adb pull -a /sdcard/ phone-files" />
      <P>List the apps you installed, find where one is stored, and copy it. Most apps are split into several files, and you need all of them:</P>
      <Code
        label="Apps"
        code={`adb shell pm list packages -3
adb shell pm path com.example.app
adb pull /data/app/THE-PATH-IT-PRINTED/base.apk`}
      />
      <P>Put a split app back with every one of its files in one command:</P>
      <Code label="Reinstall an app" code="adb install-multiple base.apk split_config.arm64_v8a.apk split_config.xxhdpi.apk" />
      <P>Save your settings as text, so you can look up how things were:</P>
      <Code
        label="Settings"
        code={`adb shell settings list system > system.txt
adb shell settings list secure > secure.txt
adb shell settings list global > global.txt`}
      />
      <P>
        Read those files, but don&rsquo;t write them all back. Many of the <C>secure</C> and <C>global</C> values identify the old installation, and restoring them blindly can break the Settings app.
      </P>

      <H2 id="export-first">Export these yourself</H2>
      <P>No computer can save these for you. Do them before the reset, in this order:</P>
      <List
        items={[
          <>
            <strong>Authenticator apps.</strong> Lose these and you can be locked out of everything else. Export or sync them, then check on a second device that the codes work.
          </>,
          <>
            <strong>Signal and WhatsApp.</strong> Use the backup option in each app&rsquo;s own settings, and wait until it says it has finished.
          </>,
          <>
            <strong>Banking and UPI apps.</strong> They are tied to the device, so you&rsquo;ll register again. Make sure your SIM works and you know your PINs.
          </>,
          <>
            <strong>Google&rsquo;s cloud backup.</strong> In Settings, search for Backup and run it now. It&rsquo;s the only way back for app data on a phone without root, and not every app takes part.
          </>,
        ]}
      />

      <H2 id="snapy">Do it all with Snapy</H2>
      <P>
        <Link href="/shipyard/snapy" className="link">Snapy</Link> is free and runs these steps for every app at once. It has a Windows app and a command line. Start with <C>doctor</C>, which tells you what your phone allows:
      </P>
      <Code
        label="Snapy command line"
        code={`python snapy.py doctor
python snapy.py capture --out D:\\phone-backup --force-cloud-backup
python snapy.py verify --snapshot D:\\phone-backup\\YOUR-SNAPSHOT`}
      />
      <P>
        It checks the copied files, asks Google&rsquo;s cloud backup to run, and writes a checklist of the apps on your phone that you must export by hand. The snapshot holds your messages and files, so encrypt it before you store it anywhere else: <C>archive --encrypt</C> does that.
      </P>

      <H2 id="restore">Restore in this order</H2>
      <List
        items={[
          <>
            <strong>Cloud backup first.</strong> Choose it in the phone&rsquo;s set-up screens, because it can be hard to start later.
          </>,
          <>
            <strong>Let the Play Store finish</strong> installing your apps.
          </>,
          <>
            <strong>Then the PC.</strong> Turn USB debugging on again and put back missing apps, permissions and settings. With Snapy, add <C>--dry-run</C> to <C>restore</C> to see every change first.
          </>,
          <>
            <strong>Files last.</strong> If your photos don&rsquo;t show in the gallery, restart the phone so it indexes them.
          </>,
        ]}
      />
      <P>
        When you think you&rsquo;re done, <C>python snapy.py diff</C> compares the phone with the snapshot and lists what is still missing.
      </P>
    </>
  );
}
