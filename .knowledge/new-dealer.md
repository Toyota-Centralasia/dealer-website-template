# A new dealer's website

**State: reference · 2026-11-25.** Only when an admin asks. For Royal Motors, the first dealer, see [status.md](status.md).

## The dealer in Identity

`https://identity-functions-adp.azurewebsites.net/api/website/company-branch?companyType=RetailerOrDealer` lists every branch with its
`CompanyId`, `CompanyName`, `CountryId` and `CountryName`. The dealer is the company; its branches give the country. As on 2026-11-25:

| Dealer | `companyId` | Country | `countryId` | Languages (default first) | Branches |
|---|---|---|---|---|---|
| Royal Motors | `1d29P` | Uzbekistan | `789Oe` | `uz`, `ru` | City, Qushbegi, Namangan |
| A-Auto | `ZAYWP` | Uzbekistan | `789Oe` | `uz`, `ru` | Tashkent |
| Otto Motors | `5eMVP` | Uzbekistan | `789Oe` | `uz`, `ru` | Samarkand |
| Uzinavto (service centre, no sales) | `rANlP` | Uzbekistan | `789Oe` | `uz`, `ru` | Tashkent |
| Beýik Ýüpek Ýoly | `gAXDA` | Turkmenistan | `yJAZe` | `ru`, `tk` | Ashgabat |
| Garagum Ulag | `2dJQP` | Turkmenistan | `yJAZe` | `ru`, `tk` | Ashgabat |
| TAJ Motors | `zARYd` | Tajikistan | `7JPg8` | `ru`, `tg` | Dushanbe, Khujand |

Read it again before starting: Identity is what counts.

## Steps

1. Copy the folder of a dealer of the same country to `site/<site>/` (short English name with hyphens, or the short name the dealer goes by: `byy`, `gu`), without `public/`.
2. `hugo.toml`: `baseURL` (`https://<site>.toyota-centralasia.com/`), `title`, `id` (the folder's name), `companyId`, `countryId`, `media` (`https://media.toyota-centralasia.com/dealer-websites/<site>/`), the languages, the email, the social links.
   `wrangler.jsonc`: the Worker's name, `tca-dealer-<site>`, and no `routes`. `static/index.html`: the title and the default language.
3. **Another country:** the second language's `content/`, `data/`, `i18n/` and the flags (`site/flags/`); `static/forms/`, the calculator (`data/`,
   `rates.json`, its photos), `site/<country>-flag.avif` and the country's name in the texts. Take them from the national site of that
   country in `Toyota-Centralasia/TCA-Website`, which has them in both languages. `static/_redirects`: the languages. A dealer in another country
   must not show Uzbekistan's prices, banks, forms or flag.
4. The dealer's own words and photos, in every language: its name in `content/` and `data/<language>/branches.json` (`panelTitle`), the logo
   (`site/logo.svg`; a new version gets a new name, as the storage never replaces a file), the about banner, the history, the offers, the promotions, the parts and their prices, the team, the reviews, the email.
   What isn't known yet stays a placeholder that names nobody and promises nothing, and goes on the dealer's list in [status.md](status.md).
5. **Pictures.** The frame's own pictures must be in the new dealer's media folder: download everything in the copied dealer's `site/`
   folder in the storage (`https://media.toyota-centralasia.com/dealer-websites/<that dealer>/site/...`) into `media/<site>/site/`; the layouts
   name them where they use `site.Params.media`. The send uploads them. Photos in the pages may link the copied dealer's folder until the dealer's own replace them, through the media command.
6. A dealer with one branch has no branch tabs, and a service centre without sales needs a decision on its pages: ask.
7. `node scripts/check.mjs`: every design file, page, section, class and label must be as in the other dealers.
8. Rows in `AGENTS.md` (The sites, Words people use), `README.md` and [status.md](status.md).
9. Hosting: [hosting.md](hosting.md).
10. Tickets: the dealer's `id` is the `website` of every request; ask a developer to add it to the lead sources.
