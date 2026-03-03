# People Data Management

Vue 3 + Vite 做的人員管理，有搜尋、排序、釘選、CRUD、無限滾動跟虛擬滾動。

People data management built with Vue 3 + Vite. Search, sort, pin, CRUD, infinite scroll, virtual scrolling.

## Quick Start

```bash
npm install
npm run dev
```

## Q&A 問答題 / Q&A

---

### Q1: 現在有 50,000 人在用，你只有 1~2 天可以優化，有哪些選項？你會選哪個？

**Now there are 50,000 people using. You only have 1~2 days to optimize, what options do you have? And which one do you pick?**

可以做的事大概有這些：/ Options I'd consider:

- **Redis 快取**：把常查的結果丟進快取，DB 就不用一直扛 / Cache hot queries, take load off DB
- **CDN**：靜態檔跟 API 丟給 CDN，流量分散掉 / Offload static + API to CDN
- **負載平衡**：多幾台 server 一起扛 / Add more servers, load balance
- **加索引**：搜尋、排序的欄位建 index，查起來快很多 / Index search/sort columns
- **限流**：別讓單一用戶吃太多 / Rate limit so one user can't hog everything
- **連線池**：DB 連線好好用，別亂開 / Connection pool for DB

**我會選 Redis 快取。 / I'd pick Redis cache.**

一兩天內弄得完，加一層 cache 在 API 前面就好。熱門查詢打到快取，DB 壓力馬上降，而且不用動 schema，出問題也好 rollback。  
*Doable in 1–2 days. Add a cache layer in front of the API. Hot queries hit cache, DB load drops. No schema changes, easy to roll back if something goes wrong.*

---

### Q2: 已經做成無限滾動了，但用戶抱怨吃太多 RAM，你會怎麼做？

**It is already designed as infinite scroll. Users are complaining it is using too much RAM on their device. What do you do?**

問題在於：一直載、一直載，每筆都畫成 DOM，幾千個節點在那邊，記憶體當然爆。  
*The issue: we keep loading and rendering every row as DOM. Thousands of nodes = RAM blows up.*

**解法就是虛擬滾動。 / Fix: virtual scrolling.**

只畫「看得到」的那幾列，其他用空白撐高度，捲動的時候再換內容。這樣不管載 500 還是 5000 筆，畫面上的 DOM 大概就 20~40 個而已。這專案用 TanStack Virtual 做，搭配 IntersectionObserver 觸發載入下一批。  
*Only render the visible rows. Use placeholders for the rest, swap on scroll. 500 or 5000 rows loaded, we still only have ~20–40 DOM nodes. This project uses TanStack Virtual + IntersectionObserver.*

還可以順便做：每批別載太多（例如 500 筆）、用 requestIdleCallback 分散渲染、或做滑動視窗，只留前後 N 筆在記憶體，其他丟掉。  
*Can also: limit batch size (e.g. 500), use requestIdleCallback to spread out rendering, or sliding window—keep only N rows in memory, drop the rest.*
