// Lets the installed app open without a connection. See sw.js.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
