# keunhong.github.io

- Feel free to borrow this template.
- Make sure to update all relevant fields in `_config.yml` and `_data`.

## Content

The home page and CV are built from the files in `_data`:

- `highlights.yml`: a few headline cards at the top of the home page. Each
  entry has `title`, `organization`, `date`, `url`, `description`, `image`
  and optional `video`. Keep it short; the full list belongs below.
- `employment.yml`: jobs on the CV, newest first. Each entry has `company`,
  `title` (your job title, shown after the employer), `description`, `dates`
  and `location`.
- `industry_research.yml`: research released by a company rather than through
  peer review, such as model launches and research blog posts. Each entry has
  `title`, `organization`, `year`, `url`, `description` and `image`, plus
  optional `image_mouseover` (a video shown on hover) and `role`. The `url`
  button reads "Read more" unless `url_label` says otherwise. An entry with a
  paper can also link it with `project_page`, `pdf` and `arxiv`, as in
  `publications.yml`.
- `publications.yml`: peer-reviewed papers and preprints only. Each entry has
  `title`, `authors` (ids from `authors.yml`), `venue`, `description`,
  `project_page` and `image`, plus optional `image_mouseover`, `arxiv`,
  `pdf` (a PDF link for papers not on arXiv), `github`, `role` and `awards`.
  For a long author list, list the first authors and add `et_al: true` to
  end the list with "et al.".

## Representative works

Add `representative: true` to an entry in `industry_research.yml` or
`publications.yml` to highlight its row and label it "Representative work".
Omit the field or set it to `false` for a standard row.

## Styles

The site's styles are in `assets/css/redesign.css`, with the design rules and
color roles described at the top of the file. Change the highlight color with
`--feature-wash`. Tailwind (`_tailwind.css`) only provides the reset and the
typography plugin for blog posts.

# License
<a rel="license" href="http://creativecommons.org/licenses/by-sa/4.0/"><img alt="Creative Commons License" style="border-width:0" src="https://i.creativecommons.org/l/by-sa/4.0/88x31.png" /></a><br />This work is licensed under a <a rel="license" href="http://creativecommons.org/licenses/by-sa/4.0/">Creative Commons Attribution-ShareAlike 4.0 International License</a>.

