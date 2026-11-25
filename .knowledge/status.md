# Status and decisions

**State: active · 2026-11-25.** The first dealer, Royal Motors, is built in Uzbek and Russian and waits for the owner's approval. Then it is
copied for the other dealers ([new-dealer.md](new-dealer.md)). Nothing is published.

## Decisions

| Date | Decision |
|---|---|
| 2026-11-25 | The dealers' websites are a clone of the TCA websites' setup (`Toyota-Centralasia/TCA-Website`): `.nib`, a Hugo site per folder, the same tools, rules and behaviour. They replace the earlier trial of one dealer in that repo (`astro/`, at `7371fe96`), whose extracted photos were reused |
| 2026-11-25 | One design for every dealer. A change of design or pages goes to all of them, in every language; the check enforces it |
| 2026-11-25 | People with write access publish themselves: they merge, or push straight to `main` |
| 2026-11-25 | Languages: Russian, and the language of the dealer's country in Identity, the national site's default first |
| 2026-11-25 | Models, trims, colours, prices, specs and photos come from VOLTS, not from the design's examples; branches, phones, addresses and hours from Identity |
| 2026-11-25 | As few components as on the TCA websites: the navigation, footer, buttons, dialogs, calculator, and what reads live data. The rest is in the pages |
| 2026-11-25 | Sections the national or main websites have are reused from there: banners, lineup, inquiry, branches with map, timeline, services, warranty, booking, questions, feedback, calculator (national); photo mosaic with its album and the team tabs (main) |
| 2026-11-25 | Each dealer's address is `https://<site>.toyota-centralasia.com`, the site's folder name first (Royal Motors: `royal-motors.toyota-centralasia.com`) |
| 2026-11-25 | Every page has the national site's phone layout, as the design has only a desktop one |

## Royal Motors: where it differs from the design

- The five models Uzbekistan has in VOLTS, not the design's eight. Prices in soum, as VOLTS has them (the design: dollars).
- All three branches of Identity (City, Qushbegi, Namangan); the design shows two.
- Both languages everywhere: the design mixes Russian, Uzbek and English. Its misspellings are corrected ("свяжуться", "COMPETIVE"), and "Отправить
  звонок" is "Заказать звонок".
- The finder's "commercial" option is off: VOLTS has no such model in Uzbekistan. "Test drive" on a model card only where VOLTS offers one, otherwise "Consultation".
- "Clearance" is left out (VOLTS has none); a fuller list of VOLTS' figures opens from "More". No partner-bank step in the calculator: its rates have one bank.
- Forms ask what Tickets asks, so they have other fields than drawn. The service page's form is the service booking its heading names, not the
  trade-in form drawn there.
- The contacts page (the design's "Support") has the dealer's menu and the national questions; the design has the national menu and English examples.
- History: two real milestones added (2023, 2026), from the Uzbekistan site. "Why us": Uzbekistan's warranty and free maintenance instead of another
  country's service package. The service photo: the dealer's own from Identity, not another dealer's building.
- Links to all models and to the models page are added to the menu, as the menu opens VOLTS' models.

## Royal Motors: placeholders to replace before launch

1. **Team:** names, roles, photos, a line each (the design has film stars and watermarked stock photos).
2. **Reviews:** real ones, with permission.
3. **Offers and promotions:** which are true, until when, and their terms. All their amounts and gifts are the design's examples.
4. **Parts:** which ones, and their prices (the design's examples, in dollars).
5. **Social links** are the national accounts; **email** `toyota-rm@gmail.com` is the design's. A directory names an existing site, `toyotaroyalmotors.uz`: ask.
6. **Uzbek texts** that the national site doesn't have were written by the agent and need a native check; the "consent" line under the support form
   and the legal information are the national ones.
7. **Banner photos** of the design are small on a large screen: `home/hero/lc300` (2048 wide), `about/hero`, and the six `about/journey` pictures (220 wide).

## In VOLTS and Identity, to correct there

- VOLTS: the black Land Cruiser 300 ("Чёрный перламутр") has photos of a white car; several colours have no photos (the page says that the
  photo is in another colour); a colour without a public name or a tone isn't listed.
- Identity: the Uzbek address of Royal Motors Namangan says Jizzakh; its Russian one has no city.

## Open questions

1. Tickets maps a request's `website` to a lead source; `royal-motors` isn't one yet (a developer's change in Tickets).
2. The map's CARTO key is the national site's: does it answer on the dealer's address?
3. Analytics (Yandex.Metrika).
4. Uzinavto is a service centre without sales: does it get a website, and which pages?
5. How quickly VOLTS and Identity changes must show: today they appear on the next publish.

## Before launch (each dealer)

1. Its placeholders above, and the owner's approval.
2. Submit each Tickets form once against Tickets' test setup.
3. A look in Safari, in Firefox and on real phones: everything was checked in Chromium only.
4. `media/site/share.jpg`; connect the Worker and launch: [hosting.md](hosting.md).
