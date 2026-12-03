# Error analysis

Largest per-query changes vs R3 (nDCG@10 for FiQA, nDCG@5 for Moneta-20).

- [fiqa] R4 worse: 6142 "How does stabilization work during an IPO?" R3=0.613 R4=0.000 delta=-0.613 expanded=['initial public offering']
- [fiqa] R4 worse: 9735 "What are “equity assets”?" R3=0.431 R4=0.000 delta=-0.431 expanded=['total assets']
- [fiqa] R4 worse: 10122 "Why diversify stocks/investments?" R3=0.390 R4=0.000 delta=-0.390 expanded=['diversification']
- [fiqa] R4 better: 4464 "Are Australian mutual fund fees large compared to US?" R3=0.000 R4=1.000 delta=+1.000 expanded=['expense ratio']
- [fiqa] R4 better: 6009 "Why can low volume move a stock price drastically?" R3=0.000 R4=0.431 delta=+0.431 expanded=['share price']
- [fiqa] R4 better: 5045 "Why are we taxed on revenue and companies on profit?" R3=0.000 R4=0.387 delta=+0.387 expanded=['net income']
- [fiqa] R5 worse: 9556 "How does pre-market trading work?" R3=1.000 R5=0.431 delta=-0.569 expanded=['hours', 'after-hours', 'a.m', 'p.m', 'orders', 'after-market']
- [fiqa] R5 worse: 9961 "Employer rollover from 403b to 401k?" R3=1.000 R5=0.500 delta=-0.500 expanded=['ira', 'plan', 'roll', 'new', 'money', 'funds']
- [fiqa] R5 worse: 9735 "What are “equity assets”?" R3=0.431 R5=0.000 delta=-0.431 expanded=['ic', 'liabilities', 'debt', 'cash', 'operations', 'account']
- [fiqa] R5 better: 691 "How to categorize credit card payments?" R3=0.500 R5=1.000 delta=+0.500 expanded=['category', 'transactions', 'mint', 'debit', 'account', 'use']
- [fiqa] R5 better: 5086 "Mortgage loan implications when tearing down existing house and building new one?" R3=0.500 R5=1.000 delta=+0.500 expanded=['value', 'collateral', 'destroy', 'bank', 'whatever', 'construction']
- [fiqa] R5 better: 6009 "Why can low volume move a stock price drastically?" R3=0.000 R5=0.431 delta=+0.431 expanded=['trade', 'shares', 'order', 'bid', 'buy', 'sellers']
