(function () {
  "use strict";

  var app = document.getElementById("app");

  function parse() {
    var parts = (location.hash || "#/").replace(/^#\/?/, "").split("/").filter(Boolean);
    if (!parts.length || parts[0] === "reserve") {
      return { area: "customer", name: "flow", step: parts[1] || "notes" };
    }
    if (parts[0] === "checkin") {
      return { area: "customer", name: "checkin", step: parts[1] || "terms", token: parts[2] || "", docLang: parts[3] || "" };
    }
    if (parts[0] === "guide") {
      return { area: "customer", name: "guide", topic: parts[1] || "" };
    }
    if (parts[0] === "r") {
      return { area: "customer", name: "record", token: parts[1] || "", action: parts[2] || "view", side: parts[3] || "", extra: parts[4] || "" };
    }
    if (parts[0] === "demo") return { area: "demo" };
    if (parts[0] === "staff") return { area: "staff", parts: parts.slice(1) };
    if (parts[0] === "contents") return { area: "contents", page: parts[1] || "home", anchor: parts[2] || "" };
    return { area: "customer", name: "flow", step: "notes" };
  }

  function render() {
    if (!location.hash) {
      location.replace("#/contents");
      return;
    }
    var route = parse();
    if (route.area === "staff") OasisStaff.render(app, route.parts);
    else if (route.area === "demo") OasisStaff.renderDemo(app);
    else if (route.area === "contents") OasisContents.render(app, route.page, route.anchor);
    else OasisCustomer.render(app, route);
  }

  document.addEventListener("click", function (event) {
    if (OasisCustomer.handleClick(event)) return;
    OasisStaff.handleClick(event);
  });
  document.addEventListener("input", function (event) {
    OasisCustomer.handleInput(event);
  });
  document.addEventListener("change", function (event) {
    if (OasisCustomer.handleChange(event)) return;
    OasisStaff.handleChange(event);
  });
  document.addEventListener("submit", function (event) {
    if (OasisCustomer.handleSubmit(event)) return;
    OasisStaff.handleSubmit(event);
  });
  window.addEventListener("hashchange", render);
  render();
})();
