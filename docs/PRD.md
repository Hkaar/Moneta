# PRD: Moneta – A Search Engine for Learning to Invest

Dec 2, 2026 · @Shava Jaya

## 1. Overview and problem

Moneta is a search engine that helps beginner investors learn US stock-market concepts. For every query it returns three things side by side: a plain-English definition, answers from an investor Q&A community, and real paragraphs from company annual reports (10-K filings) where the concept shows up.

The name comes from Juno Moneta, the Roman goddess whose temple held Rome's mint. The words "money" and "mint" both come from her name.

**The problem.** Beginners search in everyday words ("company buying back its own shares"), but expert sources use jargon ("share repurchase program"). Keyword search fails on this vocabulary gap. Beginners also learn definitions without ever seeing how real companies use the term.

**The IR angle.** The project studies two classic IR questions on financial text:

1. **Ranking:** how well do TF-IDF and BM25 (default vs. tuned) rank financial answers and filing passages?
2. **Vocabulary mismatch:** does query expansion help beginner-style queries? We compare a finance synonym dictionary built from the glossary against pseudo-relevance feedback (RM3).

The system searches three separate collections and blends the results, so it also shows a simple form of federated (vertical) search.

## 2. Target users

The main users are university students and first-time investors who know little finance vocabulary. A second group is accounting or business students who want to see textbook concepts in real reports.

| Persona | Background | Goal | Example queries |
| --- | --- | --- | --- |
| First-time investor | Non-finance student, about to open a first brokerage account | Understand basic terms and common choices | "what is an index fund", "should I pay off debt or invest", "why do companies buy back their stock" |
| Business / accounting student | Has taken intro accounting | See how real companies use a concept | "goodwill impairment example", "how do companies describe inflation risk", "what is EBITDA" |

**Query types the system must handle:**

- **Definition** ("what is a dividend"): the glossary answer comes first.
- **Advice-style question** ("is a Roth IRA worth it"): community answers come first. We label these as opinions, not financial advice.
- **Concept in practice** ("supply chain risk in tech companies"): 10-K passages come first.

## 3. Goals, non-goals and success metrics

Success means a working BM25 search over three collections, plus an evaluation that shows clearly whether query expansion helps beginner queries.

**Goals**

- Index three financial collections and return ranked results for each.
- Compare at least five ranking setups on standard IR metrics (section 7).
- Build a small test collection of our own for the 10-K passages, with relevance judgments.
- Show results in a simple search page with highlighted query terms.

**Non-goals**

- No investment advice, stock picks or price predictions.
- No live stock prices, trading or portfolio features.
- No AI-generated answers. The system only retrieves and ranks existing text.
- No user accounts or personalization.

**Success metrics**

| Metric | Target |
| --- | --- |
| nDCG@10 on the FiQA test set | Our BM25 baseline lands close to the published BEIR BM25 result (sanity check) |
| Effect of query expansion | Change in nDCG@10 and Recall@100 vs. tuned BM25, with a significance test |
| P@5 on our 10-K test queries | Reported for every setup; best setup chosen from it |
| Judge agreement on our test collection | Fleiss' kappa on 5 shared queries (aim for 0.6 or higher) |
| Response time | Under 1 second per query on the free server, once it is awake |

## 4. Data sources

All three collections are free, in English, and cover the US market. Only FiQA comes with relevance labels, so we build our own labels for the 10-K passages (section 7).

| Collection | What it is | Size and scope we use | Unit we index | Labels |
| --- | --- | --- | --- | --- |
| [FiQA-2018](https://huggingface.co/datasets/irds/beir_fiqa) (BEIR version) | Answers from the Investment section of StackExchange, 2009 to 2017 | Full set: 57,638 answers and 6,648 questions, with train, dev and test splits | One answer post | Yes, binary (relevant or not) |
| [EDGAR-CORPUS](https://huggingface.co/datasets/eloukas/edgar-corpus) | Annual reports (10-K) of US public companies, 1993 to 2020, already split into sections (Items) | Subset only: S&P 500 companies, 2020 filings, Items 1 (Business), 1A (Risk Factors) and 7 (MD&A) | Passage of about 150 to 200 words | No, we create them |
| [Investor.gov glossary](https://www.investor.gov/introduction-investing/investing-basics/glossary) (US SEC) | Plain-English definitions of investing terms, A to Z | Several hundred English entries (Spanish entries removed) | One glossary entry | No, we create them |

**Preprocessing steps**

1. **FiQA:** load with `ir_datasets` or the BEIR loader. No cleaning beyond lowercasing.
2. **EDGAR-CORPUS:** load only the 2020 configuration, because the full dataset is about 40 GB. Keep only S&P 500 companies (matched by CIK) and the three Items above. Split each Item into passages with a small overlap. Store company ID (CIK), company name, year and Item with each passage.
3. **Glossary:** collect the term and its definition into a JSON file. Also use the terms to build the finance synonym dictionary for query expansion (section 6).
4. **Company names:** map CIK to ticker and company name using the SEC's public ticker list, so users can type "Apple" or "AAPL".
5. **Text processing for all collections:** lowercase, remove stopwords, Porter stemming. Keep tickers and terms like "P/E" and "10-K" as single tokens.

## 5. Features and requirements

P0 features are the minimum for a passing project; P1 makes the evaluation interesting; P2 is only if time allows. Cut means not in this version.

| ID | Feature | Description | Priority |
| --- | --- | --- | --- |
| F1 | Indexing | Build a BM25 index for each of the three collections | P0 |
| F2 | Query processing | Apply the same tokenizing, stopword removal and stemming to queries as to documents | P0 |
| F3 | Ranked search | Return the top results from each collection, ranked by BM25 score | P0 |
| F4 | Blended results page | Show three panels: Definition, Community answers, Seen in real filings | P0 |
| F5 | Snippets | Show a short snippet with query terms highlighted, plus source details (company, year, Item, or post ID) | P0 |
| F6 | Evaluation scripts | Run every setup on the test queries and output a results table of all metrics | P0 |
| F7 | Synonym query expansion | Add finance terms from our dictionary to the query (e.g. "buyback" adds "share repurchase") | P1 |
| F8 | Pseudo-relevance feedback | RM3 expansion using the top-ranked documents | P1 |
| F13 | Ranking method switcher | Dropdown on the results page to switch between R2 to R5 live, plus a "Show scores" toggle; used to demo the evaluation in the presentation | P1 |
| F14 | Source checkboxes | "Search in" checkboxes for Glossary, Community answers and Filings, all on by default | P1 |
| F15 | Document view | Side panel with the full text, metadata, neighbouring 10-K passages and a "Why this matched" box showing each query term's share of the BM25 score | P1 |
| F16 | About the data page | Read-only page with one card per source: size, years covered, license and link | P1 |
| F9 | Filters | Filter 10-K passages by company, ticker or Item | P2 |
| F10 | Panel ordering by query type | Simple rules: "what is" puts Definition first; "should I" puts Community answers first | P2 |
| F11 | Related terms | Show glossary terms that appear in the top results, so users can keep learning | Cut |
| F12 | Spelling correction | Suggest fixes for misspelled finance terms | Cut |
| — | User accounts, settings page, editing sources | Not needed for an IR project; sources are indexed offline | Cut |

**Non-functional requirements**

- Indexes build on a normal laptop; the demo runs on free hosting (Vercel and Render), with no paid services.
- Results are reproducible: fixed random seeds and saved run files.
- Every Community answer shows a note that it is a personal opinion from 2009 to 2017, not financial advice.

**Design direction**

The look follows kovalseo.com: minimal and light, with small console-style labels and one highlighted phrase in the hero. The chosen logo and the other concepts are in [Moneta logo concepts](https://claude.ai/artifact/BfF8fRE7wPP3EbNyY9toMV).

| Element | Choice |
| --- | --- |
| Logo | Inscription (redesign D): "MONETA" in Cinzel Bold capitals with wide letter spacing, over a mint highlighter stroke; icon is a Cinzel "M" in a thin green frame on a mint square |
| Palette (Ledger green) | Background #FAFAF7, surface #EEF2EE, border #DDE3DD, text #0F1A14, muted text #5C6862, accent #0F7B4F, highlight #BFF0D4 |
| Panel tags | Definition #0F7B4F, Community answers #B45309, Seen in filings #1E40AF |
| Type | Inter for the interface; JetBrains Mono for labels, metadata and scores; Cinzel for the logo only |
| Screens | Home, Results (with search options), Document view panel, No results, About the data, Evaluation |

## 6. System design

The system has an offline part that builds three BM25 indexes once, and an online part that runs on every query.

&#91;embedded content: Moneta architecture · offline indexing and online search\]

The evaluation scripts call the same search step as the website, so measured results match what users see.

**Ranking.** Each collection is ranked with BM25. We tune k1 and b on the FiQA dev split (run R3 in section 7).

```latex
\mathrm{score}(D,Q) = \sum_{i=1}^{n} \mathrm{IDF}(q_i) \cdot \frac{f(q_i,D)\,(k_1+1)}{f(q_i,D) + k_1\left(1 - b + b\,\frac{|D|}{\mathrm{avgdl}}\right)}
```

**Query expansion.** Two options, tested separately:

- **Synonym list:** a hand-checked list of about 100 to 200 pairs, mapping beginner words to finance terms ("buyback" to "share repurchase", "P/E" to "price-to-earnings"). Expansion terms get a lower weight than the original query terms.
- **RM3:** take the top 10 documents, pick the most useful terms from them, and add those to the query.

**Why three panels instead of one merged list.** BM25 scores depend on each collection's statistics (document lengths, term frequencies). A score of 12 in FiQA does not mean the same as 12 in the 10-K index. So we show each collection's top results in its own panel, in a fixed order: Definition, Community answers, then Seen in filings. Rule-based ordering (F10) is a stretch goal.

**Worked example: "why do companies buy back their stock"**

1. **Process the query.** Lowercasing, stopword removal and stemming turn it into roughly `compani buy back stock`.
2. **Expand it (runs R4 and R5 only).** 10-Ks rarely say "buy back"; they say "share repurchase", so plain BM25 misses them.
   - Synonym list: "buy back" adds "share repurchase" at a lower weight than the user's own words.
   - RM3: search once, take the top 10 results, add their most common words (for example "repurchas", "dividend"), then search again. It needs no dictionary, but it can drift off-topic.
3. **Search all three indexes.** BM25 rewards query-word matches and weights rare words ("repurchase") above common ones ("stock"). Repeats help less each time (k1), and long passages are penalized a little (b).
4. **Blend.** Each collection's top results go into its own panel, in the fixed order: Definition, Community answers, Seen in filings.
5. **Show.** Snippets have the query words highlighted, plus source details and the "not financial advice" note on community answers.

In evaluation, the same steps run over every test query for runs R1 to R5. If R4 or R5 beats R3 with a significant difference, query expansion helped beginner queries: that is the project's headline finding.

**Tech stack**

Search runs in Python (bm25s behind a FastAPI backend on Render's free plan), and the website is Next.js on Vercel's free plan. Nothing needs Java, so it works the same on the team's Linux and Windows laptops.

| Part | Choice | Why |
| --- | --- | --- |
| Search library | `bm25s` (pure Python on NumPy/SciPy sparse matrices) | Much faster than `rank_bm25`; indexes are saved to disk and can be memory-mapped, which fits the small free server |
| Text processing | `bm25s` tokenizer with English stopwords and PyStemmer (English Snowball stemmer), for documents and queries | One tokenizer everywhere, so F2 is automatic |
| Synonym expansion (F7) | Score of the original words + a lower weight (start at 0.5) × score of the added words; weight tuned on the FiQA dev split | Original words always count more |
| RM3 (F8) | Written by the team: take the top 10 results, pick the strongest new terms, search again with them at a lower weight | `bm25s` has no RM3; about 50 lines, and easy to explain in the report |
| TF-IDF baseline (R1) | scikit-learn `TfidfVectorizer` + cosine similarity, fed the same tokens | Fair comparison with BM25 |
| Backend API | Python 3.11 + FastAPI. Endpoints: `/search` (query, ranking method, sources), `/document/{id}` (full text, neighbours, term scores), `/sources` | Automatic API docs page; the frontend talks to it in JSON |
| Frontend | Next.js (React, TypeScript) with Tailwind CSS v4 and Animate UI, with the design's color tokens; Google Fonts (Inter, JetBrains Mono, Cinzel) | Full control to match the design; the document view can be a real side panel |
| Hosting | Frontend on Vercel's free plan. Backend on Render's free plan: 512 MB RAM, 0.1 CPU, sleeps after 15 minutes idle and takes about a minute to wake | Fully online and free; open the site a minute before presenting |
| Data loading | `ir_datasets` (FiQA and its labels); Hugging Face `datasets` (EDGAR-CORPUS, 2020) filtered to S&P 500 companies; `requests` + BeautifulSoup for a one-off glossary download | Everything saved as JSONL, so indexes rebuild offline |
| Company names | SEC public ticker list, plus an S&P 500 company list to filter by CIK | Ticker and name on every 10-K result |
| Evaluation | `ir_measures` on TREC run files; SciPy paired t-test; statsmodels Fleiss' kappa | Standard metrics without writing them by hand |
| Relevance labeling | Shared Google Sheet (query, passage ID, text, one column per judge), exported to CSV and converted to qrels | Nothing to build; all 3 people label at once |
| Environment | Python `venv` + pinned `requirements.txt`; Node.js LTS for the frontend | Same setup on Linux and Windows |
| Teamwork | One GitHub repo with `backend/` and `frontend/` folders, one branch per person | Everyone runs the same versions |
| Not used | Pyserini (needs Java 21, awkward on Windows), `rank_bm25` (too slow for the free server), Streamlit, Elasticsearch, databases, Docker, neural models | Each would cost setup time or not fit the free server |

**Repository layout**

```text
moneta/
  backend/
    prepare_data.py   load, clean, filter to S&P 500, split 10-Ks into passages
    build_index.py    build the 3 bm25s indexes and the TF-IDF matrix
    search.py         one search() used by the API and the evaluation
    expand.py         synonym list and RM3
    evaluate.py       write runs R1-R5, score them, run significance tests
    api.py            FastAPI app
    requirements.txt
  data/               raw and processed JSONL (not committed)
  indexes/            built indexes (committed if each file is under GitHub's
                      100 MB limit, otherwise downloaded during Render's build)
  qrels/              FiQA labels and Moneta-20 labels
  runs/               TREC run files
  frontend/           Next.js app (pages, components, styles/tokens.css)
  README.md
```

**Setup checks.**

- Day 1: everyone installs the Python requirements and runs one `bm25s` search on FiQA. The demo lead creates the Next.js app.
- Day 2: a "hello" frontend is live on Vercel and a "hello" FastAPI is live on Render, so deployment problems show up early.
- Day 3: load all three indexes in one process and check memory stays under about 400 MB. If not, memory-map the indexes, or serve FiQA from a smaller sample online while the evaluation still uses the full set.

## 7. Evaluation plan

We evaluate every ranking setup on two test sets: FiQA's official labels, and a small test collection we build for the 10-K passages. The main metric is nDCG@10 on FiQA (the BEIR standard) and nDCG@5 on our own set.

**Runs to compare**

| Run | Setup | Notes |
| --- | --- | --- |
| R1 | TF-IDF with cosine similarity | Classic baseline; first to cut if time runs out |
| R2 | BM25, default parameters | Main baseline |
| R3 | BM25, tuned k1 and b | Small grid search on the FiQA dev split, never on test |
| R4 | R3 + synonym expansion (F7) | Tests our finance dictionary |
| R5 | R3 + RM3 feedback (F8) | Tests automatic expansion |

**Test set A: FiQA.** Use the official test split and its labels. Report nDCG@10, MAP, MRR@10, P@5 and Recall@100.

**Test set B: our own ("Moneta-20"), 10-K passages only.** The glossary is small, so we check it by eye in the demo instead of labeling it.

1. On days 1 to 3, write 20 beginner-style queries (about 7 each). About half are definitions; half are "concept in practice".
2. Run R1 to R5. Pool the top 5 passages per query from every run.
3. Split the queries between the three of us. Judge each pooled passage on a 0 to 2 scale: 0 not relevant, 1 partly relevant, 2 clearly relevant.
4. All three judge the same 5 queries. Report Fleiss' kappa (agreement among 3 judges), then settle disagreements by discussion.
5. Report nDCG@5, P@5 and MRR@5. Skip recall, because pooled labels miss some relevant passages.

**Significance and analysis**

- Compare R4 and R5 against R3 with a paired t-test or randomization test across queries (p < 0.05). With only 20 queries on test set B, also report the size of each difference, not just the p-value.
- Error analysis: pick 3 queries where expansion helped most and 3 where it hurt most, and explain why (for example, query drift from RM3).
- Tools: TREC-format run files, scored with `pytrec_eval` or `ir_measures`.

## 8. Team, timeline and deliverables

The plan fits 3 people and 11 days, from Thu Dec 3 to Sun Dec 13, with Dec 14 as a buffer. Each person owns one part, and all three label 10-K passages on days 4 to 6.

| Role | Owns | Main days |
| --- | --- | --- |
| Data and ranking lead | Loading and chunking the collections, indexes, BM25 tuning, synonym list, RM3 | 1 to 6 |
| Evaluation lead | Test queries, pooling, labeling rules, metrics, significance tests | 1 to 9 |
| Demo and report lead | Next.js frontend and deployment, error analysis, report and slides | 1 to 11 |

&#91;embedded content: 11-day plan · four phases\]

Days 4 to 6 (Dec 6 to 8) are the bottleneck: labels for test set B must be done before the results table can be finished.

**If you fall behind, cut in this order**

1. Keep the demo minimal: one search box and the three panels, no extra styling. (The demo itself is required, so it can't be cut.)
2. Drop run R1 (TF-IDF).
3. Use 15 test queries instead of 20.
4. Drop the 10-K panel's company filter (already P2).

**Deliverables**

- [ ] Code repository with a README that rebuilds the indexes and reruns every experiment
- [ ] Moneta-20 test collection: 20 queries and their relevance labels
- [ ] Results table for runs R1 to R5 on both test sets, with significance results
- [ ] Working demo search page (required), shown live in the presentation
- [ ] Written report and presentation slides

## 9. Risks, assumptions and open questions

The biggest risk is time: making the 10-K labels by hand takes longer than people expect, so queries are written on days 1 to 3 and labeling must finish by day 6.

| Risk | Effect | What we do |
| --- | --- | --- |
| Hand-labeling takes too long | No results for test set B | 20 queries, top-5 pooling, 10-K passages only; all 3 people label on days 4 to 6 |
| Free backend is small (512 MB RAM, 0.1 CPU) and sleeps after 15 minutes | Out-of-memory crash, or a slow first search | Memory-mapped `bm25s` indexes; memory check on day 3; open the site a minute before presenting |
| Next.js + FastAPI is more work than a Python-only demo | Demo not ready in time | Frontend starts on day 1 with fake data; only the screens in F4 and F13 to F16; "hello" versions deployed on day 2 |
| EDGAR-CORPUS is very large | Slow downloads, memory errors | Load only 2020, S&P 500 companies and three Items |
| FiQA answers are old opinions (2009 to 2017) | Users may treat them as advice | Show the date range and a "not financial advice" note on every answer |
| RM3 drifts off-topic | Worse results on some queries | Report it honestly in the error analysis; that is a finding too |
| 10-K language is dense | Beginners find passages hard to read | Show the glossary definition first, and link terms to it |

**Assumptions**

- Indexing and BM25 come from existing libraries (bm25s, chosen over Pyserini and `rank_bm25`).
- The demo is online: Next.js on Vercel and FastAPI on Render's free plan. Open it a minute before presenting so the backend wakes up.
- The datasets may be used for a class project. FiQA is released for research use; EDGAR-CORPUS uses the Apache 2.0 license.

**Confirmed requirements**

- **Deadline:** around Dec 12 to 14. The plan runs from Thu Dec 3 to Sun Dec 13. If the deadline turns out to be Dec 12, start the report on day 9, alongside the error analysis.
- **Hand-in:** a written report and a presentation.
- **Demo:** required. A working search page is P0 and cannot be cut.
- **Libraries:** allowed for indexing and BM25.

## Sources

- [beir/fiqa dataset card (ir-datasets)](https://huggingface.co/datasets/irds/beir_fiqa): corpus and query counts
- [BEIR paper (Thakur et al.)](https://arxiv.org/abs/2104.08663): FiQA as a retrieval benchmark, nDCG@10 as the main metric
- [Mafin paper (FiQA description)](https://arxiv.org/pdf/2402.12177): StackExchange source, 2009 to 2017, binary relevance
- [EDGAR-CORPUS dataset card](https://huggingface.co/datasets/eloukas/edgar-corpus): 10-K filings 1993 to 2020, split by Item, no labels
- [Investor.gov glossary (US SEC)](https://www.investor.gov/introduction-investing/investing-basics/glossary)
