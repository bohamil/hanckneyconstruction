(function () {
  "use strict";

  var config = window.HACKNEY_ANALYTICS || {};
  var ga4Id = (config.ga4MeasurementId || "").trim();
  var isLocalhost = /^(localhost|127\.0\.0\.1|::1)$/.test(window.location.hostname);
  var hasGa4 = /^G-[A-Z0-9]+$/i.test(ga4Id) && ga4Id !== "G-XXXXXXXXXX" && (!isLocalhost || config.trackLocalhost === true);
  hasGa4 = hasGa4 && (window.location.hostname === "hackney-construction.com" || window.location.hostname === "www.hackney-construction.com" || (isLocalhost && config.trackLocalhost));
  var debug = Boolean(config.debug) || /[?&]debug_tracking=1\b/.test(window.location.search) || isLocalhost;
  var test=window.hcRoof || {};
  if (test.preview || debug) hasGa4=false;
  var sentOnce = {};

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  if (hasGa4) {
    var gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ga4Id);
    document.head.appendChild(gaScript);

    window.gtag("js", new Date());
    window.gtag("config", ga4Id, {
      send_page_view: true,
      anonymize_ip: true,
      transport_type: "beacon",
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_flags: "SameSite=Lax;Secure"
    });
  }

  function clean(value) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 100);
  }

  function pageType() {
    var path = route;
    if (path.indexOf("/service-areas/") === 0) return "service_area";
    if (path.indexOf("/blog/") === 0 || path === "/blog.html") return "blog";
    if (path.indexOf("roof-replacement") !== -1) return "roof_replacement";
    if (path.indexOf("radon-mitigation") !== -1) return "radon_mitigation";
    if (/^\/(roof-repair|metal-roofing|storm-damage|fresh-roof)\.html$/.test(path)) return path.slice(1,-5).replace(/-/g, "_");
    return "home";
  }

  // Retain only known campaign codes and the service leading to the form.
  var route = window.location.pathname;
  if (location.protocol === 'file:') {
    var canonical = document.querySelector('link[rel=canonical]');
    if (canonical) route = new URL(canonical.href).pathname;
  }
  var town = /^\/service-areas\/(indianola|chariton|knoxville|centerville|osceola|corydon|albia|norwalk|carlisle)-ia-/.exec(route);
  var service = town ? "replace" : ({
    "/roof-repair.html":"repair", "/roof-replacement.html":"replace", "/radon-mitigation.html":"radon",
    "/storm-damage.html":"storm", "/metal-roofing.html":"metal", "/fresh-roof.html":"fresh"
  })[route] || "";
  var campaign = new URLSearchParams(location.search).get("utm_campaign");
  var context = {service:service, source:town ? "town" : service || pageType(),
    town:town ? town[1][0].toUpperCase()+town[1].slice(1) : ""};
  try {
    if (["gbp_profile","chariton_farmhouse","roof_repair","roof_replacement"].includes(campaign)) {
      sessionStorage.setItem("hc_campaign",campaign);
    } else if (campaign) {
      sessionStorage.removeItem("hc_campaign");
    }
    if (pageType() !== "home") {
      sessionStorage.setItem("hc_page",JSON.stringify(context));
    } else if (location.hash === "#quote" && sessionStorage.getItem("hc_page")) {
      context = JSON.parse(sessionStorage.getItem("hc_page"));
    }
    if (pageType() === "home") sessionStorage.removeItem("hc_page");
    context.campaign = sessionStorage.getItem("hc_campaign") || "";
  } catch (_) { /* The form also works without browser storage. */ }
  window.hackneyAttribution = context;

  function track(name, params, onceKey) {
    if (onceKey && sentOnce[onceKey]) return;
    if (onceKey) sentOnce[onceKey] = true;

    var payload = Object.assign({
      page_path: route,
      page_type: pageType()
    }, params || {});

    if (variant) {
      payload.experiment_id = "hc_roof_trial_1";
      payload.variant = variant;
    }
    if (hasGa4) {
      window.gtag("event", name, payload);
      var split={click_to_call:"call",click_to_text:"text",quote_submit_attempt:"attempt",
        quote_form_start:"start",quote_pitch_check:"screen"}[name];
      if(variant && split) window.gtag("event","roof_"+split+"_"+variant.toLowerCase(),payload);
    }

    if (debug) {
      console.info("[Hackney tracking]", name, payload);
    }
  }

  var variant = test.arm || "";
  window.hackneyEvent = track;
  // Distinct names make both counts readable without creating custom GA dimensions.
  if (variant && hasGa4) {
    var suffix=variant.toLowerCase();
    function expose() {
      if (document.visibilityState!=="visible") return;
      document.removeEventListener("visibilitychange",expose);
      track("roof_view_"+suffix,{},"visible_page");
      try {
        var saved=JSON.parse(localStorage.getItem(test.key));
        if (saved.ref===test.ref && !saved.seen) {
          saved.seen=true;
          localStorage.setItem(test.key,JSON.stringify(saved));
          track("roof_enroll_"+suffix,{},"enrolled");
        }
      } catch (_) { /* Skip enrollment if persistence was unavailable. */ }
    }
    document.addEventListener("visibilitychange",expose);
    expose();
  }

  function classifyLink(link) {
    var href = link.getAttribute("href") || "";
    var text = clean(link.innerText || link.getAttribute("aria-label") || href);

    if (href.indexOf("tel:") === 0) {
      return { event: "click_to_call", params: { link_text: text, click_location: getLocation(link) } };
    }

    if (href.indexOf("sms:") === 0) {
      return { event: "click_to_text", params: { click_location: getLocation(link) } };
    }
    if (href.indexOf("mailto:") === 0) {
      return { event: "email_click", params: { link_text: text, click_location: getLocation(link) } };
    }

    if (href === "#quote" || href.indexOf("/#quote") !== -1 || href.indexOf("index.html#quote") !== -1) {
      return { event: "quote_click", params: { link_text: text, click_location: getLocation(link) } };
    }

    if (/google\.com|goo\.gl|facebook\.com|freshroof\.com/i.test(href)) {
      return {
        event: "outbound_click",
        params: {
          link_text: text,
          link_domain: safeDomain(href),
          click_location: getLocation(link)
        }
      };
    }

    return null;
  }

  function safeDomain(href) {
    try {
      return new URL(href, window.location.href).hostname.replace(/^www\./, "");
    } catch (error) {
      return "unknown";
    }
  }

  function getLocation(element) {
    if (element.closest(".safe-hero, .page-hero")) return "hero";
    if (element.closest(".sticky-call")) return "sticky_call_bar";
    if (element.closest(".site-header, header")) return "header";
    if (element.closest(".quote-section, #quote")) return "quote_section";
    if (element.closest(".footer, footer")) return "footer";
    if (element.closest("#gallery")) return "gallery";
    if (element.closest(".conversion-band")) return "conversion_band";
    return "body";
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest("a");
    if (link) {
      var clickEvent = classifyLink(link);
      if (clickEvent) track(clickEvent.event, clickEvent.params);
    }

    var galleryButton = event.target.closest && event.target.closest("[data-gallery-index]");
    if (galleryButton) {
      track("gallery_view", {
        gallery_index: galleryButton.getAttribute("data-gallery-index") || "",
        click_location: "gallery"
      });
    }
  }, true);

  if ("IntersectionObserver" in window) {
    var quote = document.querySelector("#quote-form");
    if (quote) {
      var quoteObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            track("quote_form_view", { section: "quote" }, "quote_form_view");
            quoteObserver.disconnect();
          }
        });
      }, { threshold: 0.1 });
      quoteObserver.observe(quote);
    }
  }

  var scrollMarks = [50, 90];
  function checkScrollDepth() {
    var scrollable = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollable <= 0) return;

    var depth = Math.round((window.scrollY / scrollable) * 100);
    scrollMarks.forEach(function (mark) {
      if (depth >= mark) {
        track("scroll_depth", { percent_scrolled: mark }, "scroll_depth_" + mark);
      }
    });
  }

  window.addEventListener("scroll", checkScrollDepth, { passive: true });
})();
