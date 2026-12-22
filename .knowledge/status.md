# Status and decisions

**State: active · 2026-12-10.** The first dealer, Royal Motors, is built in Uzbek and Russian and waits for the owner's approval. Then it is
copied for the other dealers ([new-dealer.md](new-dealer.md)). It is published at https://royal-motors.toyota-centralasia.com, closed to search engines.
The second, A-Auto, is a copy of Royal Motors (2026-12-02), for testing the editing of a dealer's own content and as the start of its website; published at https://a-auto.toyota-centralasia.com since 2026-12-10, closed to search engines.
On 2026-12-10 Otto Motors (Uzbekistan), Taj Motors (Tajikistan), Beyik Yüpek Yoly (`byy`) and Garagum Ulag (`gu`, both Turkmenistan) were made
from A-Auto, and published the same day at their addresses, closed to search engines. With them, every dealer in Identity but Uzinavto has a website.

## Decisions

| Date | Decision |
|---|---|
| 2026-11-25 | The dealers' websites are a clone of the TCA websites' setup (`Toyota-Centralasia/TCA-Website`): `.nib`, a Hugo site per folder, the same tools, rules and behaviour. They replace the earlier trial of one dealer in that repo (`astro/`, at `7371fe96`) |
| 2026-11-25 | One design for every dealer. A change of design or pages goes to all of them, in every language; the check enforces it |
| 2026-11-25 | People with write access publish themselves: they merge, or push straight to `main`. Superseded 2026-12-22 |
| 2026-12-22 | TCA publishes every dealer's website, after its team checks the preview, to keep the brand the same on every dealer. Dealers send for review only and never merge or push to `main`; a push to `main` builds nothing (`README.md`, Publishing: TCA only) |
| 2026-11-25 | Languages: Russian, and the language of the dealer's country in Identity, the national site's default first |
| 2026-11-25 | Models, trims, colours, prices, specs and photos come from VOLTS, not from the design's examples; branches, phones, addresses and hours from Identity |
| 2026-11-25 | As few components as on the TCA websites: the navigation, footer, buttons, dialogs, calculator, and what reads live data. The rest is in the pages |
| 2026-11-25 | Sections the national or main websites have are reused from there: banners, lineup, inquiry, branches with map, timeline, services, warranty, booking, questions, feedback, calculator (national); photo mosaic with its album and the team tabs (main) |
| 2026-11-25 | Each dealer's address is `https://<site>.toyota-centralasia.com`, the site's folder name first (Royal Motors: `royal-motors.toyota-centralasia.com`) |
| 2026-11-25 | A form says in its subject what was asked, on which website and page, as staff see only the subject in the CRM; in Russian from both languages. Parts are sent as part inquiries. The support form on the contacts page keeps the subject the visitor chooses |
| 2026-11-25 | Every page has the national site's phone layout, as the design has only a desktop one |
| 2026-11-26 | Media is in the media storage (Cloudflare R2, `media.toyota-centralasia.com`), one folder per dealer, not in the repo. The send uploads new media through GitHub, so nobody keeps a key on their computer. Nothing there is ever replaced or deleted |

## Royal Motors: where it differs from the design

- The models Uzbekistan has in VOLTS, with its prices in soum, and all three branches of Identity.
- Both languages everywhere, with the design's misspellings corrected.
- No "commercial" option in the finder, no "Clearance" and no partner-bank step in the calculator: there is no data for them. "Test drive" on a model
  card only where VOLTS offers one, otherwise "Consultation".
- Forms ask what Tickets asks. The service page has the service booking form.
- The contacts page has the dealer's menu and the national questions. The menu lists every model, and the models page has its own entry ("Model tanlaş", "Подбор модели").
- 2026-11-25: the model pages' colours card (07) is hidden, as VOLTS lacks photos and names of many colours. It is still built: `.ks-colors` in
  `site.css` hides it.
- History has two more milestones (2023, 2026), from the Uzbekistan site; "Why us" has Uzbekistan's warranty and free maintenance.

- 2026-11-27: the national Uzbekistan legal review is carried over (TCA-Website pull request 58): a privacy policy page, linked in the footer
  and from a consent line under every form; the legal information names Toyota Central Asia FC LLC and has the dealer and distributor section;
  the calculator notes are one footnote; the Prado fuel voucher is marked ended (30 April 2026); the service banner on phones has its
  description first. Vacancies, news and the HEV banner stay on the national site.

## Royal Motors: placeholders to replace before launch

1. **Team:** names, roles, photos, a line each.
2. **Reviews:** real ones, with permission.
3. **Offers and promotions:** which are true, until when, and their terms. Their amounts and gifts are examples.
4. **Parts:** which ones, and their prices. A new part needs its own `data-subject`.
5. **The six pop-ups of "Your way with Toyota"** on the about page: their texts are examples, their photos are from the promotions and home pages.
6. **Social links** are the national accounts; the **email** is the design's. Ask the dealer for theirs, and whether they have a website already.
7. **Uzbek texts** that the national site doesn't have need a native check; the "consent" line under the support form and the legal information are the
   national ones.
8. **Privacy policy and legal information** name Toyota Central Asia FC LLC as the operator and Royal Motors as the dealer the requests go
   to. The dealer's own legal name and details, and whether it is an operator of its own, need the dealer and a legal check.
9. **Larger photos:** `home/hero/lc300`, `about/hero`, and the six `about/journey` pictures are small on a large screen.

## A-Auto: what is still Royal Motors' or a placeholder

Copied from Royal Motors on 2026-12-02: Identity company `ZAYWP`, one branch (Tashkent), so the branches section has no tabs. Its name and
Tashkent replace Royal Motors and its cities in both languages. Besides Royal Motors' own list above (team, reviews, offers, parts, pop-ups,
social links, email, Uzbek check, legal check, larger photos):

1. **Photos** in the pages still link Royal Motors' media folder, including the Royal Motors City showroom (home banner, about banner, the way
   to a Toyota), with alt texts that now name A-Auto. A-Auto's own photos replace them.
2. **History:** the 2023 and 2026 milestones are placeholders that name nobody; the photos are Royal Motors'.
3. **Footer logo, flags, social icons and dialog pictures** are copies of Royal Motors', in A-Auto's own media folder.
4. **Email** is the design's (`toyota-rm@gmail.com`); Identity has none for A-Auto.

## Logos

2026-12-10: the footer logo is `site/logo.svg` in each dealer's media folder (it was `site/footer-logo.svg`, the same for everyone). A-Auto's and
Otto Motors' are taken from the official lockups the dealers gave. Taj Motors', BYY's and GU's are made from Royal Motors' logo with the dealer's
name in Toyota Type, until the dealers give their own.

## Otto Motors: what is still a placeholder

Made from A-Auto on 2026-12-10: Identity company `5eMVP`, one branch (Samarkand). The same list as A-Auto's above, with Samarkand in place of
Tashkent. The promotions' rules still list the participating dealers as the national site does.

## Taj Motors, BYY and GU: what is still a placeholder

Made from A-Auto on 2026-12-10, in Russian (the default) and the country's language: Taj Motors (`zARYd`, Dushanbe and Khujand), BYY (`gAXDA`)
and GU (`2dJQP`, both Ashgabat). Besides A-Auto's list (photos, team, reviews, offers, parts, history, email `toyota-rm@gmail.com`, social links):

1. **No prices or financing.** VOLTS has no prices for Turkmenistan and Tajikistan, and these countries have no banks' programmes on the
   national sites: the calculator shows "on request" and no figures, and the offers speak of credit and instalments without rates.
2. **Distributor.** The legal information and privacy policy name TOYOTA CENTRAL ASIA FZE (UAE), as the national sites of these countries do,
   with the country's law on personal data in general words. Needs a legal check, and the dealer's own legal name.
3. **Turkmen and Tajik** texts are new translations, taken where they could be from the national sites: a native speaker should read them.
4. **Taj Motors' two branches** have the same name in Identity ("Toyota TAJ Motors"), so their tabs read the same: the names are changed in Identity.
5. **Forms** are the national sites' for that country.
6. **Free maintenance** (an Uzbekistan offer) is left out of these sites.

## In VOLTS and Identity, to correct there

- VOLTS: photos of the black Land Cruiser 300 ("Чёрный перламутр" shows a white car), and photos, public names or tones missing for several colours.
- Identity: the Uzbek address of Royal Motors Namangan says Jizzakh; its Russian one has no city.

## Open questions

1. Tickets maps a request's `website` to a lead source; `royal-motors` isn't one yet (a developer's change in Tickets).
2. Analytics (Yandex.Metrika).
3. Uzinavto is a service centre without sales: does it get a website, and which pages? 2026-12-10: the dealers' own list has no Uzinavto, and Taj Motors' single website for both branches is to be confirmed.
4. How quickly VOLTS and Identity changes must show: today they appear on the next publish.
5. 2026-12-01, asked by marketing: the trade-in form ("Оценить автомобиль" on the home page, the short contact form) should let the visitor
   choose a model. That changes what the form asks and sends, so it is a developer's change in the form's structure (`static/forms/`)
   and in Tickets.
6. 2026-12-02, asked by marketing: the models banner's driving cars (`{{< model-drive >}}`) should show the RAV4 HEV in white, in that row
   only. The row shows each model's eighth VOLTS showcase photo (bronze for the RAV4), and the white colour has no other side photo. Choosing
   another photo for one model is a data change: a developer's (for example, the row taking the published colour's side photo, or VOLTS
   getting a white showcase photo). A white side photo with the bronze one's shadow, at the same size and place, was made for it
   (`temp/rav4-white-side.png` on marketing's computer). Its wheels then go in `data/drive.json` at about `300 621, 1095 625`.

## Before launch (each dealer)

1. Its placeholders above, and the owner's approval.
2. Submit each Tickets form once against Tickets' test setup.
3. A look in Safari, in Firefox and on real phones, and at the map on the dealer's own address.
4. A share image, `site/share.jpg` with the media command; connect the Worker and launch: [hosting.md](hosting.md).
