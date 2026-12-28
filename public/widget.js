// Embeddable chat widget. Add this to ANY website, just before </body>:
//   <script src="http://YOUR-SERVER:5000/widget.js"></script>
(function () {
  var script = document.currentScript;
  var origin = script && script.src ? new URL(script.src).origin : "http://localhost:5000";

  var button = document.createElement("button");
  button.setAttribute("aria-label", "Open chat");
  button.textContent = "✦";
  button.style.cssText =
    "position:fixed;right:20px;bottom:20px;width:60px;height:60px;border:none;border-radius:50%;" +
    "cursor:pointer;font-size:26px;color:#fff;z-index:2147483646;" +
    "background:linear-gradient(135deg,#a66cff,#467bff);box-shadow:0 0 25px rgba(131,86,255,.7);";

  var frame = document.createElement("iframe");
  frame.src = origin + "/index.html?embed=1";
  frame.title = "Aerora AI chat";
  frame.style.cssText =
    "position:fixed;right:20px;bottom:92px;width:380px;height:600px;max-width:calc(100vw - 24px);" +
    "max-height:calc(100vh - 110px);border:1px solid rgba(177,145,255,.45);border-radius:18px;" +
    "display:none;z-index:2147483647;box-shadow:0 10px 40px rgba(0,0,0,.45);background:#0d0d26;";

  var open = false;
  button.addEventListener("click", function () {
    open = !open;
    frame.style.display = open ? "block" : "none";
    button.textContent = open ? "✕" : "✦";
  });

  document.body.appendChild(frame);
  document.body.appendChild(button);
})();
