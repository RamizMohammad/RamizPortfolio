"use client";

import { useEffect } from "react";

/** The live site. Local runs and preview deployments are left out, so they don't mix into the numbers. */
const LIVE = ["mohammadramiz.in", "www.mohammadramiz.in"];

/** Where the law asks for a yes before analytics cookies are set: the EU and EEA, the UK and Switzerland. */
const ASK_FIRST = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" ");

/**
 * Firebase Analytics. It loads with the other extras, once the page has finished and the browser is idle,
 * and an ad blocker or a browser without cookies simply means no count. Google Analytics follows page
 * changes, outbound clicks and downloads by itself (Enhanced measurement), so nothing is sent by hand.
 */
export default function Analytics() {
  useEffect(() => {
    if (!LIVE.includes(window.location.hostname)) return;
    (async () => {
      const [{ firebaseApp }, { getAnalytics, isSupported, setConsent }] = await Promise.all([import("@/lib/firebase"), import("firebase/analytics")]);
      if (!(await isSupported())) return;
      setConsent({ analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", region: ASK_FIRST });
      getAnalytics(firebaseApp());
    })().catch(() => {});
  }, []);
  return null;
}
