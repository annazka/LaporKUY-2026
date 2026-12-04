# LaporKUY!

**Short pitch**

Report damaged infrastructure in Jakarta with a photo and a map pin. Track repairs, and add evidence to an existing case when the damage matches.

**Try it out**

- Live demo: https://laporkuy.online/
- Public report explorer: https://laporkuy.online/profile/reports
- Source code: https://github.com/annazka/LaporKUY-2026
- Local setup: https://github.com/annazka/LaporKUY-2026/blob/uji-coba/README.md#run-the-project-locally

## Inspiration

When several people see the same pothole, they may each report it without knowing whether anyone is already handling it. Residents need a way to follow what happens after submitting a photo. Operators need to know when several submissions are evidence for one repair.

We built LaporKUY! for Jakarta residents and the operators who review infrastructure reports. We started with a concrete question: can a resident submit useful evidence and later check what changed at that location?

## What it does

Residents upload a photo and mark the location on a map. Google Gemini suggests a damage category and describes what it can see in the photo. An operator can verify the report, schedule the repair, and post progress updates with evidence.

LaporKUY! can attach a submission to an existing case when the category matches, the locations are within 25 metres, and the photos show the **same physical damage**. Similar-looking potholes can remain separate cases. Evidence from an additional account counts as support, and each account counts once per case.

Anyone can browse the public map, filter reports by status and date, and open a case to follow its timeline. The original reporter can confirm the finished repair or ask for another inspection. The prototype also demonstrates points and voucher redemption for confirmed repairs.

## How we built it

Next.js, React, and TypeScript power the website and API. Supabase provides authentication, PostgreSQL, and photo storage. The server uses Google Gemini for photo analysis and visual comparison. Sharp prepares comparison images, Leaflet renders the maps, and Vercel hosts the app. OpenStreetMap supplies map data, and Photon supports address search.

The matching process first filters by category and distance, then compares the photos. The database rechecks that the case is still eligible before attaching the evidence. Reports with uncertain matches can remain separate. The public explorer counts cases independently of upvotes so repeated evidence does not inflate the case total.

## Challenges and what we learned

The hardest part was deciding when two photos show the same damage. Location alone can group two distinct potholes on one street, and different viewpoints can make the same pothole look different. We narrowed the candidate set before asking the model to compare images and kept operator verification in the workflow.

We also learned to treat a failed map load separately from a failed report load. Users can still read the report list if map tiles fail. We designed the repair timeline to preserve schedule changes and use the latest repair evidence when available, so a resolved case does not display its original damage photo as the repair result.

## Work completed during LaunchPad Hacks

The original repository records the first implementation and initial Gemini integration on October 19, 2026. The team added the draggable location pin, photo-based report fields, and visual duplicate matching on October 30. Public report analytics and exploration followed on November 9, with address and coordinate search on November 10. The team also prepared the English interface for this submission.

The submission repository is a copy of our existing LaporKUY! project, which was also prepared for MIA 2026. The copy has rewritten Git timestamps. The original repository preserves the development dates listed above. Third-party technology and assets are credited below.

Original development history: https://github.com/annazka/LaporKUY/commits/uji-coba/

## Demo walkthrough

1. Open the [public report explorer](https://laporkuy.online/profile/reports). No account is required.
2. Choose a status or date range. Select a category in the chart to filter the map and report list.
3. Open a report to see its status and available evidence. The landing page’s [How it works](https://laporkuy.online/#cara-kerja) section also illustrates the full flow from submission through repair confirmation.
4. To try the authenticated workflow, create a resident account and confirm your email. Select **Submit a report**, upload an authorized photo of infrastructure damage, and choose a location. For a demo, you can stop at the analysis and location preview without creating a test case in the live data. Operator actions require an authorized operator account.

## Scope and credits

LaporKUY! is a prototype focused on Jakarta. It has no official government integration, and its points and vouchers are for testing. Report counts describe the data in the prototype. AI suggestions still require operator review.

- **Libraries and services:** Next.js, React, TypeScript, Tailwind CSS, Lucide, Sharp, Leaflet, Supabase, Google Gemini, and Vercel.
- **Maps and fonts:** OpenStreetMap contributors, Photon by Komoot, and Plus Jakarta Sans.
- **Data and assets:** The public explorer uses reports supplied to the prototype. Jakarta background media and voucher illustrations are separate from report evidence.
- **AI assistance:** Gemini assists with photo analysis and duplicate comparison in the app. OpenAI Codex assisted with development and preparation of this submission.
