# Before glo collects real data from teens

This is a planning checklist, not legal advice. Rules differ by place and keep changing, so have a lawyer who knows children's privacy confirm each point. Until then, keep friends and the checkout email as a demo.

**Accounts are now real.** They save an email, nickname, age group and password, so sections 1 to 3 already apply. Under-13s give a parent's email, and the parent approves by opening a link. Ask the lawyer whether that link is strong enough proof of permission, and whether the age for asking a parent should be higher than 13 anywhere you launch.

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
- [ ] Set a deletion date for the list.
- [ ] Confirm each email address, and put an unsubscribe link in every message.
- [ ] Don't add ad tracking. Check what your web host logs, because hosts often record visitor IP addresses.
- [ ] **Visit recordings (Lucky Orange) and feedback (Usersnap):** these collect data from everyone who opens the site, including children. Ask the lawyer whether you need permission first, especially for under-13s, and in the EU and UK. Lucky Orange has a "Require Consent" setting, and its terms say birthdates and biometric data must not be sent to it.
- [ ] Set up a contact address for privacy questions.

## 4. Extra steps for the app's features
- [ ] **Photo try-on:** face scans can fall under strict biometric laws. The try-on now finds the points of a visitor's face and body to place makeup and clothes. It does this on the device, and keeps and sends nothing. Ask the lawyer whether you still need permission first, especially for under-18s and in places such as Illinois. Keep it that way if you can, get permission before storing any photo, and don't train AI on them without clear permission.
- [ ] **Style profile:** make it private by default, and don't use it for targeted ads to minors.
- [ ] **Friend voting:** limit it to approved friends, and add blocking, reporting and moderation.
- [ ] **Body image:** avoid scoring faces or bodies, and get advice on skincare suggestions for young skin.
- [ ] **Shopping:** decide who is allowed to pay, and how parents approve it.

## 5. Creators and money
- [ ] Join each store's affiliate program, or get its agreement, before earning from links. Until then, say clearly that the brands aren't partners.
- [ ] Ask brands before using their logos or product photos. The demo uses neither.
- [ ] Pull live prices from the stores, or show the date each price was checked.
- [ ] Label paid or commission picks clearly, beside the pick, in words teens understand.
- [ ] Write creator terms covering rates, payment, taxes and honest recommendations.
- [ ] If a creator is under 18, involve a parent and check contract and child-work rules.
- [ ] Get written permission before using any creator's name, photo or posts.

## 6. If you connect real AI
- [ ] Choose a provider whose terms allow use by teens, and send it as little personal data as possible.
- [ ] Say what the AI does and where it can be wrong.
- [ ] Test matches and suggestions across skin tones, sizes, hair types and budgets.

## 7. Final go-ahead
- [ ] Legal review finished for every launch location.
- [ ] Privacy and terms pages live.
- [ ] Sign-up, parent permission, unsubscribe and deletion all tested from start to finish.
- [ ] Demo wording removed from the site **only after** everything above is done. The Privacy section in `index.html` must be updated at the same time.

## Where to read more
- US: Federal Trade Commission, "Complying with COPPA: Frequently Asked Questions" (ftc.gov)
- UK: Information Commissioner's Office, "Children's Code" (ico.org.uk)
- EU: GDPR Article 8, plus the data protection authority in each country
