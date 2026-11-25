# Status and decisions

**State: active · 2026-11-25.** The first dealer, Royal Motors, is built in Uzbek and Russian and waits for the owner's approval. Then it is
copied for the other dealers ([new-dealer.md](new-dealer.md)). Nothing is published.

## Decisions

| Date | Decision |
|---|---|
| 2026-11-25 | The dealers' websites are a clone of the TCA websites' setup (`Toyota-Centralasia/TCA-Website`): `.nib`, a Hugo site per folder, the same tools, rules and behaviour. They replace the earlier trial of one dealer in that repo (`astro/`, at `7371fe96`) |
| 2026-11-25 | One design for every dealer. A change of design or pages goes to all of them, in every language; the check enforces it |
| 2026-11-25 | People with write access publish themselves: they merge, or push straight to `main` |
| 2026-11-25 | Languages: Russian, and the language of the dealer's country in Identity, the national site's default first |
| 2026-11-25 | Models, trims, colours, prices, specs and photos come from VOLTS, not from the design's examples; branches, phones, addresses and hours from Identity |
| 2026-11-25 | As few components as on the TCA websites: the navigation, footer, buttons, dialogs, calculator, and what reads live data. The rest is in the pages |
| 2026-11-25 | Sections the national or main websites have are reused from there: banners, lineup, inquiry, branches with map, timeline, services, warranty, booking, questions, feedback, calculator (national); photo mosaic with its album and the team tabs (main) |
| 2026-11-25 | Each dealer's address is `https://<site>.toyota-centralasia.com`, the site's folder name first (Royal Motors: `royal-motors.toyota-centralasia.com`) |
| 2026-11-25 | Every page has the national site's phone layout, as the design has only a desktop one |

## Royal Motors: where it differs from the design

- The models Uzbekistan has in VOLTS, with its prices in soum, and all three branches of Identity.
- Both languages everywhere, with the design's misspellings corrected.
- No "commercial" option in the finder, no "Clearance" and no partner-bank step in the calculator: there is no data for them. "Test drive" on a model
  card only where VOLTS offers one, otherwise "Consultation".
- Forms ask what Tickets asks. The service page has the service booking form.
- The contacts page has the dealer's menu and the national questions. Links to all models and to the models page are in the menu.
- History has two more milestones (2023, 2026), from the Uzbekistan site; "Why us" has Uzbekistan's warranty and free maintenance.

## Royal Motors: placeholders to replace before launch

1. **Team:** names, roles, photos, a line each.
2. **Reviews:** real ones, with permission.
3. **Offers and promotions:** which are true, until when, and their terms. Their amounts and gifts are examples.
4. **Parts:** which ones, and their prices.
5. **Social links** are the national accounts; the **email** is the design's. Ask the dealer for theirs, and whether they have a website already.
6. **Uzbek texts** that the national site doesn't have need a native check; the "consent" line under the support form and the legal information are the
   national ones.
7. **Larger photos:** `home/hero/lc300`, `about/hero`, and the six `about/journey` pictures are small on a large screen.

## In VOLTS and Identity, to correct there

- VOLTS: photos of the black Land Cruiser 300 ("Чёрный перламутр" shows a white car), and photos, public names or tones missing for several colours.
- Identity: the Uzbek address of Royal Motors Namangan says Jizzakh; its Russian one has no city.

## Open questions

1. Tickets maps a request's `website` to a lead source; `royal-motors` isn't one yet (a developer's change in Tickets).
2. Analytics (Yandex.Metrika).
3. Uzinavto is a service centre without sales: does it get a website, and which pages?
4. How quickly VOLTS and Identity changes must show: today they appear on the next publish.

## Before launch (each dealer)

1. Its placeholders above, and the owner's approval.
2. Submit each Tickets form once against Tickets' test setup.
3. A look in Safari, in Firefox and on real phones, and at the map on the dealer's own address.
4. `media/site/share.jpg`; connect the Worker and launch: [hosting.md](hosting.md).
