# Security

Please report a weakness in private, not as an issue: on GitHub open the **Security** tab of this
repository and choose **Report a vulnerability**. Say what an attacker needs, what they reach and how to
repeat it.

Only the newest release gets fixes.

What the app trusts and what it does not:

- It has no server and no telemetry. It goes online only for Google's platform-tools and the community
  package list, both over HTTPS.
- The community list, the names a phone reports and adb's answers are not trusted. A way to run a command
  on the phone or the computer with one of them, or to remove a protected package, is a weakness.
- Only valid package names, network addresses and six-digit codes reach adb.
