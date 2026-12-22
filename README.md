# 3d-flight-booking

Open **Start Flight.cmd** on Windows to use the local server. It listens on [127.0.0.1](http://127.0.0.1:4186/) and stores bookings in reservations.sqlite. The full self-contained version is [Exports/Flight.html](Exports/Flight.html). It works offline in a browser with WebGL 2 enabled.

## Deploy to Vercel

Import the GitHub repository with the project root set to the repository root. Select **Other** and keep the build settings from `vercel.json`. The install runs inside Source. The build publishes only `dist/index.html` and the Hire me function. No database is required. The demo stores sample tickets in each visitor’s browser. Only use fictional passenger details.

To enable WhatsApp, set **FLIGHT_WHATSAPP** in Vercel Project Settings → Environment Variables for Production before deploying. Use the full international number with country code and digits only. Redeploy after changing it. The number is omitted from the browser bundle. Anyone following the redirect can see the destination number. With no setting, Hire me opens Instagram.

For a local build use `npm ci --prefix Source --include=dev` and `node build-static.mjs` at the repo root.

## Try a booking

1. Scroll down or swipe up on the aircraft to take off. Scroll back to rewind. Play, the slider, arrow keys and Page Up or Page Down also control the motion. Search flights skips takeoff.
2. Change the route, future departure date, cabin and number of adults. Drag to orbit the plane. Select Search flights or scroll forward to see the fares.
3. Pick a departure to play the roof lift or scroll to preview the highlighted fare. The wheel and slider take over from playback at any point. Rewind to return to the fares.
4. Select a seat on the aircraft or use the row controls. Switch between Top view, Row, Seat view and Tour. Drag the cabin to look around. Use the × beside a selected seat to remove it. The Aircraft button reverses the roof lift.
5. After picking one seat per traveller, continue to close the roof and choose baggage and meals. Use sample passenger details and a fictional email. Check the total and explicitly confirm the simulated booking. No charge is made and no email is sent.
6. Control the landing or skip to the boarding pass. Use Save or print pass to print or export a PDF. My trips lists the passes in this browser and offers cancellation.

Reduced motion skips flight transitions. The site is silent. Sound is available separately in the reel.

## How it works

The airport list comes from the [OurAirports public data](https://ourairports.com/data/). The included snapshot covers 4,134 airports with scheduled service and three-letter codes. Routes are illustrative combinations of those airports. Times, durations, availability, classes, taxes and fares are demo data. The same cabin layout is used for both fares. Neither fare issues a real ticket. The airport scenery is illustrative.

Server bookings are scoped to a browser cookie. Stored records are local to this computer. Cancellation removes a trip and releases the seats. Clearing the cookie loses access to those trips. The offline file stores its own history using browser storage and does not sync with the server. Keep personal information out of this demo.

## Rebuild

Use Node.js 22.13 or newer. Run `npm ci`, `npm run build` and `npm start` inside Source. Use `FLIGHT_DB=:memory:` for temporary test data. The browser bundle includes its own assets. Video assets and captures are in a separate folder outside Website.

## Code & contact

The opening and flight search screens show **Get code**, **Buy me a coffee** and **Hire me**. Choose **Get code** to open the contact panel. Select **Request code on Instagram** and comment **FLIGHT** on the flight booking reel by [@swe_adarsh_nule](https://www.instagram.com/swe_adarsh_nule/) to request the code.

To connect **Hire me** to WhatsApp, set the server environment variable `FLIGHT_WHATSAPP` to your international number, digits only, and restart the server. For local use, put the same setting in the ignored file `Source/.env.whatsapp`. Only deploy this setting to a server you control. The page links to `/hire`. Opening it redirects the visitor to WhatsApp, where the number can be seen.

The optional settings in [Source/creator.js](Source/creator.js) are public.

- `supportURL` opens a public HTTPS coffee or tip page.
- `contactURL` sets a fallback profile or email link for offline copies and servers without WhatsApp configured. It defaults to Instagram.

Run `npm run build` from Source after editing the links. This updates both the server page and offline export. On public HTTPS deployments, **Copy demo link** shares only the website address without query parameters or fragments.
