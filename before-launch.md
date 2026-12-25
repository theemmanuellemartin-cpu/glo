# Before glo collects real data from teens

This is a planning checklist, not legal advice. Rules differ by place and keep changing, so have a lawyer who knows children's privacy confirm each point. Until then, keep friends as a demo.

**Accounts are now real.** They save an email, nickname, age group, password and the answers to the style forms (hair, skin, makeup, clothes, goal and budget). So sections 1 to 3 already apply. **Everyone has to finish those forms to get in**, so ask the lawyer whether you can require that, especially for under-13s. **The email at checkout is now real too:** it goes to the glo team through Netlify Forms, after a "13 or older" checkbox. People can also send feedback there without an email. Feedback has no age question, so decide what to do if a child shares something private. Under-13s give a parent's email, and the parent approves by opening a link. Ask the lawyer whether that link is strong enough proof of permission, and whether the age for asking a parent should be higher than 13 anywhere you launch.

## 1. Decide who can sign up
- [ ] Choose the countries and US states you'll launch in. This decides which rules apply.
- [ ] Set a minimum age for each place.
- [ ] Replace the "13 or older" checkbox. It tells people which answer gets them in. A neutral question, such as date of birth with no hint about the cutoff, is a better start. Ask a lawyer whether you need a stronger age check.
- [ ] Decide what happens when someone is too young: collect nothing more and delete what they entered.

## 2. Get parent permission where required
- [ ] **US, under 13:** the federal children's privacy law (COPPA) generally requires verified parent permission before collecting personal information. This can apply if glo is aimed at under-13s, or if you know a user is under 13.
- [ ] **EU:** where you rely on a child's consent, a parent must approve below an age each country sets, from 13 to 16.
- [ ] **UK:** that age is 13. The Children's Code also sets design standards for services likely to be used by under-18s.
- [ ] **Elsewhere:** check each place. Some set the age higher, and some US states have extra rules for teens under 18.
- [ ] Choose a permission method that confirms it's really a parent. A checkbox or a "parent's email" box alone may not be enough.
- [ ] Let parents see, delete and withdraw permission for their child's data.

## 3. Collect less and protect it
- [ ] For the interest list at checkout, collect only an email and what you need to confirm age and permission.
- [ ] Write a privacy policy teens can understand: what you collect, why, who sees it, how long you keep it and how to delete it.
- [ ] Choose an email service that allows this use, and sign its data agreement.
- [ ] Use a secure (HTTPS) site, limit who can open the list, and have a plan for a data leak.
- [ ] Set a deletion date for the list. Emails stay in the project's Forms page until you delete them there.
- [ ] Give people a way to ask for their email to be removed, and add it to the Privacy section.
- [ ] Confirm each email address, and put an unsubscribe link in every message.
- [ ] Don't add ad tracking. Check what your web host logs, because hosts often record visitor IP addresses.
- [ ] **Visit recordings (Lucky Orange) and feedback (Usersnap):** these collect data from everyone who opens the site, including children. Ask the lawyer whether you need permission first, especially for under-13s, and in the EU and UK. Lucky Orange has a "Require Consent" setting, and its terms say birthdates and biometric data must not be sent to it.
- [ ] **Find your shades:** Level 2 members' skin tone and undertone answers are saved to their accounts. Ask the lawyer whether that counts as sensitive information where you launch, especially for under-13s, and whether you need permission first. Selfies are read on the person's device and never sent, but ask whether face-scanning (biometric) laws still apply.
- [ ] **Shade lists:** the shades in `data.js` were read from the stores in December 2026. Check them every few months, because brands add and drop shades. The undertones and skin ranges are glo's own judgement, so have a makeup artist look them over.
- [ ] Set up a contact address for privacy questions.

## 4. Extra steps for the app's features
- [ ] **Photo try-on:** face scans can fall under strict biometric laws. The try-on now finds the points of a visitor's face and body to place makeup and clothes. It does this on the device, and keeps and sends nothing. Ask the lawyer whether you still need permission first, especially for under-18s and in places such as Illinois. Keep it that way if you can, get permission before storing any photo, and don't train AI on them without clear permission.
- [ ] **Style profile:** make it private by default, and don't use it for targeted ads to minors.
- [ ] **Friend voting:** limit it to approved friends, and add blocking, reporting and moderation.
- [ ] **Body image:** avoid scoring faces or bodies, and get advice on skincare suggestions for young skin.
- [ ] **Shopping:** people buy from the stores, so glo never sees a card or address. At checkout, anyone who isn't logged in as 18 or older has to tick that an adult is paying. That isn't proof, and the "See at" links on products don't ask. Ask the lawyer whether it's enough.

## 5. Creators and money
- [ ] **To earn from sales, join each store's affiliate program.** Until you do, people can still buy, but glo earns nothing. When a program accepts you, use it to make a link to the product, then paste that link at `/desk` under "Links that earn a cut". glo then uses it and labels it by itself.
- [ ] Guides from 2026 say Sephora's program runs on Rakuten Advertising, and Target and adidas use Impact. Check each store's own website, because programs change.
- [ ] Tell each program that glo is for teens, and check its rules before you apply. Some don't accept sites used by children, or need the owner to be 18 or older.
- [ ] Affiliate links can set cookies that count sales. Ask the lawyer whether you need permission first, especially for under-13s and in the EU and UK.
- [ ] **Get permission for the product photos.** glo shows the stores' own photos for all 82 products from 59 brands (in `products/`), and nobody has asked the brands yet. Some show models, who have rights in their photos too. The photos belong to them, and some show their logos. The first page also shows 11 of them around a phone (`POPPING` and `phone()` in `app.js`). That looks more like advertising, so ask those brands first. Many affiliate programs give you photos you're allowed to use, so join those first, then swap these out or ask each brand. To take one down, remove `photo: true` from its line in `data.js` and delete its file, and glo shows the drawing again.
- [ ] Open every product link once and check that it's the right item. Stores block automatic checks, and pages move when something sells out.
- [ ] Pull live prices from the stores, or show the date each price was checked.
- [ ] Label paid or commission picks clearly, beside the pick, in words teens understand.
- [ ] Write creator terms covering rates, payment, taxes and honest recommendations.
- [ ] If a creator is under 18, involve a parent and check contract and child-work rules.
- [ ] Get written permission before using any creator's name, photo or posts.
- [ ] **Creators can be 13 or older.** That relies on the date of birth they typed. Nobody asks a parent of a 13 to 17 year old yet, although their name and page are public, an AI agent researches them, and they share a group chat with adults. Ask the lawyer whether a parent has to agree first.
- [ ] **The creators' chat mixes teens and adults.** Messages can't include links, usernames or phone numbers, but a filter can miss things. Decide who reads the chat and reports at `/desk`, and how often.
- [ ] **How creators get in:** they put a glo code on their own profile. The code reads the follower count from the same page, then an AI agent researches them. It lets in clear yeses. Everyone else waits at `/desk`. The minimum is `MIN_FOLLOWERS` in `netlify/lib/creators.js`.
- [ ] **AI research on real people:** ask the lawyer what you have to tell applicants, how long you can keep the reports, and how someone can see or correct theirs. Some places have rules for decisions made by AI. Applications and profile details are sent to Anthropic's AI model through Netlify, and Anthropic keeps them for 30 days.
- [ ] YouTube and TikTok pages are read automatically. Check that their terms allow this, or switch to their official services. Instagram always needs a person.
- [ ] **Creators and teens:** answers can't include links, usernames or phone numbers, but a filter can miss things. Read answers and the creators' chat at `/desk` often, and give members a way to report an answer.
- [ ] **Brands, deals and messages with teens:** creators from 13 can apply for deals and trade private messages with brands, who are adults. Nobody asks a parent first; the pages only tell them to. Messages can't hold links, usernames or phone numbers, each side can report or block, and you can read everything at `/desk`. Have a lawyer check this before you let real brands in. It covers child-safety rules for messaging, work permits and contracts for minors, and who has to agree.
- [ ] Decide who reads reported brand messages at `/desk`, how fast, and what to do if someone asks a teen to meet or talk elsewhere.
- [ ] **How brands get in:** they prove their website is theirs with a code or a work email, then an AI agent researches them. It lets in clear yeses. The same agent checks each product. It puts clear yeses in the shop, sends clear problems back to the brand, and leaves the rest for you at `/desk`. It only looks when a product is added or changed, so a store page could change later.
- [ ] Write rules for brands: what they can sell to teens, how fast they pay, refunds, and what gets them removed. glo doesn't handle the money or contracts for deals.
- [ ] Paid work has to be clear to shoppers. glo labels looks with a partner's products, and labels ambassadors. Check that this is enough where you launch.
- [ ] Write rules for creators, covering what they can say, paid or gifted looks, and what gets someone removed.

## 6. Memberships
Memberships are practice only until a Stripe secret key is saved in the site's settings as `STRIPE_SECRET_KEY`. After that, $1.99 and $4.99 are charged every month.
- [ ] Try the whole thing with a Stripe **test** key first: join, move between levels, cancel, and delete an account.
- [ ] **Parents:** anyone under 18 is asked to have a parent or guardian pay, and the payment page asks for the adult's name. That isn't proof. Ask the lawyer whether it's enough, especially for under-13s.
- [ ] **Renewals:** many places have rules for subscriptions that renew by themselves, such as clear prices, reminders and easy canceling. Check them, and write down your refund rules.
- [ ] Turn on receipts and failed-payment emails in Stripe, and check whether you need to charge sales tax.
- [ ] **Price drops:** 70 products are checked once a day on the live site, a few each hour, by reading the price on the store's page. Check that each store allows this. Update the other 10 by hand at `/desk`.
- [ ] **Questions for creators:** decide who answers, how fast, and what to do if someone shares something private or worrying. Only your Netlify team can open `/desk`.

## 7. The Tote Challenge with real friends
Right now players vote with example friends, whose looks and votes are made up. Before real people can play together:
- [ ] Friends need to be approved by both people, with blocking and reporting. Decide what under-13s can do.
- [ ] Keep looks to the drawn pieces, as they are now. Photos or typed captions would need someone to check them.
- [ ] Hide who voted for what, and think about how it feels to get no votes.
- [ ] Six weekly themes repeat in order. Add more in `CHALLENGES` in `data.js`.

## 8. If you connect real AI
- [ ] Choose a provider whose terms allow use by teens, and send it as little personal data as possible.
- [ ] Say what the AI does and where it can be wrong.
- [ ] Test matches and suggestions across skin tones, sizes, hair types and budgets.

## 9. Final go-ahead
- [ ] Legal review finished for every launch location.
- [ ] Privacy and terms pages live.
- [ ] Sign-up, parent permission, unsubscribe and deletion all tested from start to finish.
- [ ] Demo wording removed from the site **only after** everything above is done. The Privacy page in `app.js` must be updated at the same time.

## Where to read more
- US: Federal Trade Commission, "Complying with COPPA: Frequently Asked Questions" (ftc.gov)
- UK: Information Commissioner's Office, "Children's Code" (ico.org.uk)
- EU: GDPR Article 8, plus the data protection authority in each country
