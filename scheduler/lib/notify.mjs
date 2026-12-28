/** A Windows notification; clicking it opens the page. Failing to show one never matters to a run. */
import { spawn } from 'node:child_process';

// The words travel as environment variables, so nothing in them can become a command.
const SCRIPT = `
[void][Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]
$x = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent('ToastText02')
$t = $x.GetElementsByTagName('text')
[void]$t.Item(0).AppendChild($x.CreateTextNode($env:TOAST_TITLE))
[void]$t.Item(1).AppendChild($x.CreateTextNode($env:TOAST_TEXT))
$x.DocumentElement.SetAttribute('activationType', 'protocol')
$x.DocumentElement.SetAttribute('launch', $env:TOAST_URL)
$id = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe'
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($id).Show([Windows.UI.Notifications.ToastNotification]::new($x))`;

export const notifier = (url) => (title, text) => {
  console.log(`${new Date().toLocaleTimeString()}  ${title}. ${text}`);
  if (process.platform !== 'win32') return;
  spawn('powershell', ['-NoProfile', '-NonInteractive', '-Command', SCRIPT], {
    windowsHide: true, stdio: 'ignore', env: { ...process.env, TOAST_TITLE: title, TOAST_TEXT: text, TOAST_URL: url },
  }).on('error', () => {});
};
