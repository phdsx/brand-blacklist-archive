const paths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  archive: '<rect x="4" y="4" width="16" height="4" rx="1"/><path d="M6 8v12h12V8m-9 4h6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  external: '<path d="M7 17 17 7M8 7h9v9"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  tag: '<path d="M20 13 13 20 4 11V4h7l9 9Z"/><path d="M8 8h.01"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 17 5-5 4 4 4-5 5 5M8 8h.01"/>',
  link: '<path d="m10 14 4-4m-4 6-2 2a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m0 4a3 3 0 0 0 4 0l4-4a3 3 0 0 0-4-4l-2 2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
};

const icons = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
const collator = new Intl.Collator('zh-Hans');
const sections = [
  ['overview', '档案总览', 'grid'],
  ['records', '品牌档案', 'archive'],
  ['events', '关联事件', 'layers'],
  ['about', '收录说明', 'info'],
];
const queries = new URLSearchParams(location.search);
const offline = globalThis.brandArchiveOffline;
const home = offline ? location.pathname : './';
const id = queries.get('id');
const view = sections.some(([key]) => key === queries.get('view')) ? queries.get('view') : 'overview';
const filters = {
  q: queries.get('q') || '',
  category: queries.get('category') || '',
  country: queries.get('country') || '',
  reason: queries.get('reason') || '',
  sort: queries.get('sort') || 'listed',
  page: Math.max(1, Number.parseInt(queries.get('page'), 10) || 1),
};
const main = document.querySelector('#content');
const lightbox = document.querySelector('#lightbox');
const pageSize = 6;

const shortTitles = new Map([
  ['德芙七夕官方带货视频鼓励女性出轨', '七夕带货视频鼓励女性出轨'],
  ['沪上阿姨按性别发优惠券：女性每月领券，男性被排除', '按性别发饮品券，排除男性'],
  ['茉莉奶白联名软色情游戏《恋与深空》，用“脱衣”水敏卡物化男性', '联名“脱衣”水敏卡物化男性'],
  ['喜茶以“女生专享”实施性别歧视，系统拒绝男性领取暖心优惠券', '“女生专享”优惠券歧视男性'],
  ['盼盼借女权叙事卖货，用“半桶油”性羞辱男性，并拒绝处罚责任人', '用“半桶油”性羞辱男性，拒绝处罚责任人'],
  ['达利园公开展示女权标语，让品牌和商品成为女权宣传背景', '直播展示标语，借品牌宣扬女权'],
]);
const cutTagsTitle = '剪男顾客吊牌，把恶意退货栽赃给男性';
for (const brand of ['罗蒙', '马克华菲', '匹克', '特步', 'Dickies']) {
  shortTitles.set(`${brand}发动岁月史书：${cutTagsTitle}`, cutTagsTitle);
}

const displayTitle = record => shortTitles.get(record.eventTitle) || record.eventTitle;
const namedTitle = record => shortTitles.has(record.eventTitle) ? `${record.name}：${displayTitle(record)}` : record.eventTitle;

function urlFor(params = {}) {
  const query = new URLSearchParams(params).toString();
  return query ? `?${escape(query)}` : escape(home);
}

function detailLink(record) {
  const back = view === 'events' && queries.get('event') ? { event: queries.get('event') } : {};
  for (const [key, value] of Object.entries(filters)) {
    if (value && (key !== 'sort' || value !== 'listed') && (key !== 'page' || value !== 1)) back[key] = value;
  }
  return urlFor({ id: record.id, from: view, ...back });
}

function imageUrl(image) {
  return escape(offline ? offline.images[image.src] : image.src);
}

function sourceUrl(source) {
  try {
    const url = new URL(source.url);
    return ['https:', 'http:'].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

const imagesFor = record => (record.images || []).filter(image =>
  /^assert\/[a-z0-9][a-z0-9._-]*\.(?:png|jpe?g|webp|gif)$/i.test(image?.src || '') && (!offline || Object.hasOwn(offline.images, image.src)));
const sourcesFor = record => (record.sources || []).filter(sourceUrl);
const normalize = value => String(value).normalize('NFKC').toLocaleLowerCase().trim();
const parts = category => [category?.primary, category?.secondary].filter(Boolean);
const tagsFor = record => parts(record.category).join(' / ');
const reasonsFor = record => parts(record.reason).join(' / ');
const dateLabel = value => value ? escape(value) : '未记录';
const formattedSnapshot = value => {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? '未记录' : new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(date);
};

function renderNav(records) {
  const active = id ? 'records' : view;
  document.querySelector('#navigation').innerHTML = sections.map(([key, title, symbol]) => `
    <a class="nav-link" href="${urlFor(key === 'overview' ? {} : { view: key })}" ${key === active ? 'aria-current="page"' : ''}>
      ${icons(symbol)}<span>${title}</span>${key === 'records' ? `<small>${records.length}</small>` : ''}
    </a>`).join('');
  document.querySelector('#crumb').textContent = id ? '品牌详情' : sections.find(([key]) => key === active)[1];
}

function metric(symbol, label, count, unit) {
  return `<div class="metric"><span class="metric-icon">${icons(symbol)}</span><div><span>${label}</span><div class="metric-value">${count}<small>${unit}</small></div></div></div>`;
}

function overview(records, events) {
  const count = new Set(records.map(record => record.name)).size;
  const regions = new Set(records.map(record => record.country).filter(Boolean)).size;
  const evidence = new Set(records.flatMap(record => imagesFor(record).map(image => image.src))).size;
  return `<section class="hero">
    <div class="hero-content">
      <div class="hero-kicker"><span></span> 品牌事件档案</div>
      <h1>品牌黑名单数据库</h1>
      <p>按品牌查找入黑原因、事件经过、截图与原始来源。</p>
      <a class="hero-button" href="#records-heading">浏览品牌档案${icons('arrow')}</a>
    </div>
    <div class="hero-graphic" aria-hidden="true">
      <div class="graphic-orbit orbit-outer"></div><div class="graphic-orbit orbit-inner"></div>
      <span class="graphic-dot"></span><span class="graphic-dot second"></span>
      <div class="graphic-file back"></div><div class="graphic-file front">
        <div class="file-header"><i></i><i></i><i></i></div><b></b><b></b><b></b><b></b>
        <span class="file-stamp">${icons('archive')}</span>
      </div>
    </div>
  </section>
  <section class="metrics" aria-label="数据库统计">
    ${metric('archive', '收录品牌', count, '个')}
    ${metric('layers', '独立事件', events.length, '起')}
    ${metric('globe', '覆盖国家 / 地区', regions, '个')}
    ${metric('image', '存档截图', evidence, '张')}
  </section>`;
}

function selectOptions(name, label, data) {
  return `<label class="select"><span class="sr-only">${label}</span><select name="${name}">
    <option value="">${label}</option>${data.map(value => `<option value="${escape(value)}" ${filters[name] === value ? 'selected' : ''}>${escape(value)}</option>`).join('')}
    </select>${icons('down')}</label>`;
}

function relatedUrl(eventId) {
  return urlFor({ view: 'events', event: eventId });
}

function card(record, index) {
  const image = imagesFor(record)[0];
  const initials = /^[\p{Script=Latin}\d]/u.test(record.name) ? record.name.slice(0, 2).toUpperCase() : record.name.slice(0, 2);
  const alias = (record.aliases || []).find(value => /^[A-Za-z0-9]/.test(value));
  const badge = record.reason?.secondary || record.reason?.primary;
  return `<article class="record-card">
    <div class="record-top">
      <div class="record-brand"><span class="monogram tone-${index % 5}" aria-hidden="true">${escape(initials)}</span><div>
        <h3><a class="record-link" href="${detailLink(record)}">${escape(record.name)}</a></h3>
        <span class="brand-sub">${escape([alias, record.country].filter(Boolean).join(' · '))}</span>
      </div></div>
      ${badge ? `<span class="reason-chip" title="${escape(reasonsFor(record))}">${escape(badge)}</span>` : ''}
    </div>
    <div class="record-body">
      <div><h4>${escape(displayTitle(record))}</h4><p>${escape(record.summary)}</p></div>
      ${image ? `<img class="record-thumb" src="${imageUrl(image)}" alt="" loading="lazy" width="62" height="60">` : ''}
    </div>
    <div class="record-footer">
      <span>${icons('calendar')}<time>${dateLabel(record.eventDate)}</time></span>
      <span class="card-category">${escape(record.category?.secondary || record.category?.primary)}</span>
      <span class="card-arrow">${icons('external')}</span>
    </div>
  </article>`;
}

function compareRecords(a, b) {
  const byName = collator.compare(a.name, b.name) || a.id.localeCompare(b.id);
  if (filters.sort === 'name') return byName;
  const key = filters.sort === 'event' ? 'eventDate' : 'listedAt';
  return (b[key] || '').localeCompare(a[key] || '') || byName;
}

function renderDirectory(records) {
  const options = key => [...new Set(records.map(record => record[key]?.primary).filter(Boolean))].sort(collator.compare);
  const countries = [...new Set(records.map(record => record.country).filter(Boolean))].sort(collator.compare);
  for (const [key, allowed] of [['country', countries], ['category', options('category')], ['reason', options('reason')], ['sort', ['listed', 'event', 'name']]]) {
    if (!allowed.includes(filters[key])) filters[key] = key === 'sort' ? 'listed' : '';
  }
  main.insertAdjacentHTML('beforeend', `<section class="directory" aria-labelledby="records-heading">
    <div class="section-heading"><div><h${view === 'overview' ? '2' : '1'} id="records-heading" tabindex="-1">品牌档案</h${view === 'overview' ? '2' : '1'}><p>按品牌名称、事件或分类查找记录。</p></div>
    <label class="select sort"><span class="sr-only">排序方式</span><select name="sort" form="filters">
      <option value="listed">最近收录</option><option value="event">最近发生</option><option value="name">品牌名称</option>
    </select>${icons('down')}</label></div>
    <form id="filters" class="filters" role="search" aria-label="搜索和筛选品牌">
      <label class="search">${icons('search')}<span class="sr-only">搜索品牌、别名或事件</span><input type="search" name="q" placeholder="搜索品牌、别名或事件..." autocomplete="off" value="${escape(filters.q)}"></label>
      ${selectOptions('category', '全部品类', options('category'))}
      ${selectOptions('country', '全部国家 / 地区', countries)}
      ${selectOptions('reason', '全部收录原因', options('reason'))}
    </form>
    <div class="results-bar"><p id="result-count" role="status"></p><button id="clear" class="text-button" type="button" hidden>清除筛选</button></div>
    <div id="results"></div>
    <nav id="pagination" class="pagination" aria-label="档案分页"></nav>
  </section>`);
  const form = document.querySelector('#filters');
  const sort = form.elements.sort;
  const clear = document.querySelector('#clear');
  const pagination = document.querySelector('#pagination');
  const searchable = new Map(records.map(record => [record.id, normalize([
    record.name, ...(record.aliases || []), record.eventTitle, displayTitle(record), record.summary, record.country, ...parts(record.category), ...parts(record.reason),
  ].join(' '))]));
  sort.value = filters.sort;

  function renderResults(updateUrl) {
    const terms = normalize(filters.q).split(/\s+/).filter(Boolean);
    const matching = records.filter(record => (!filters.category || record.category?.primary === filters.category)
      && (!filters.country || record.country === filters.country)
      && (!filters.reason || record.reason?.primary === filters.reason)
      && terms.every(term => searchable.get(record.id).includes(term))).sort(compareRecords);
    const pages = Math.max(1, Math.ceil(matching.length / pageSize));
    filters.page = Math.min(filters.page, pages);
    const offset = (filters.page - 1) * pageSize;
    document.querySelector('#result-count').innerHTML = `显示 <strong>${matching.length}</strong> 条记录${matching.length !== records.length ? ` / 共 ${records.length} 条` : ''}`;
    clear.hidden = ![filters.q, filters.category, filters.country, filters.reason].some(Boolean);
    document.querySelector('#results').innerHTML = matching.length
      ? `<div class="record-grid">${matching.slice(offset, offset + pageSize).map(record => card(record, records.indexOf(record))).join('')}</div>`
      : `<div class="empty">${icons('search')}<h3>没有找到符合条件的档案</h3><p>试试其他关键词，或清除筛选条件。</p></div>`;
    pagination.innerHTML = pages > 1 ? `<button type="button" data-step="-1" aria-label="上一页" ${filters.page === 1 ? 'disabled' : ''}>${icons('left')}</button>
      <span>第 ${filters.page} / ${pages} 页</span><button type="button" data-step="1" aria-label="下一页" ${filters.page === pages ? 'disabled' : ''}>${icons('right')}</button>` : '';
    if (updateUrl && !offline) {
      const url = new URL(location.href);
      for (const [key, value] of Object.entries(filters)) {
        if (value && (key !== 'sort' || value !== 'listed') && (key !== 'page' || value !== 1)) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      history.replaceState(null, '', url);
    }
  }

  const update = event => {
    if (!Object.hasOwn(filters, event.target.name) || filters[event.target.name] === event.target.value) return;
    filters[event.target.name] = event.target.value;
    filters.page = 1;
    renderResults(true);
  };
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', update);
  sort.addEventListener('change', update);
  clear.addEventListener('click', () => {
    for (const key of ['q', 'category', 'country', 'reason']) filters[key] = form.elements[key].value = '';
    filters.page = 1;
    renderResults(true);
    form.elements.q.focus();
  });
  pagination.addEventListener('click', event => {
    const step = event.target.closest('[data-step]')?.dataset.step;
    if (!step) return;
    filters.page += Number(step);
    renderResults(true);
    document.querySelector('#records-heading').focus();
  });
  renderResults(false);
}

function groupEvents(records) {
  const events = new Map();
  for (const record of records) {
    const key = record.eventId || `record:${record.id}`;
    if (!events.has(key)) events.set(key, { key, records: [] });
    events.get(key).records.push(record);
  }
  for (const event of events.values()) {
    event.records.sort((a, b) => (b.eventDate || '').localeCompare(a.eventDate || '') || collator.compare(a.name, b.name));
    event.date = event.records[0].eventDate;
  }
  return [...events.values()].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

function renderEventRecords(event) {
  const [first] = event.records;
  const titleLink = record => `<a class="event-title-link" href="${detailLink(record)}">${escape(namedTitle(record))}${icons('external')}</a>`;
  if (event.records.length === 1) return `<h2>${titleLink(first)}</h2>`;
  const title = displayTitle(first);
  if (event.records.every(record => displayTitle(record) === title)) {
    return `<h2>${escape(title)}</h2><div class="event-brands">${event.records.map(record =>
      `<a href="${detailLink(record)}">${escape(record.name)}${icons('external')}</a>`).join('')}</div>`;
  }
  return `<ul class="event-records">${event.records.map(record => `<li>${titleLink(record)}</li>`).join('')}</ul>`;
}

function renderEvents(events) {
  const selected = queries.get('event');
  const current = events.find(event => event.key === selected);
  const shown = current ? [current] : events;
  main.innerHTML = `<section class="page-heading">
    <h1>${current ? '同事件品牌档案' : '关联事件'}</h1>
    <p>${current ? '查看同一事件涉及的品牌及各自的档案。' : '同一事件涉及多个品牌时，可从这里查看各品牌的记录。'}</p>
    ${current ? `<a class="inline-link" href="?view=events">${icons('left')}全部事件</a>` : ''}
  </section>
  ${selected && !current ? '<p class="notice">未找到指定事件，以下是全部已收录事件。</p>' : ''}
  <div class="event-list">${shown.map(event => `<article class="event-card">
    <span class="metric-icon">${icons('layers')}</span>
    <div><div class="event-date"><time>${dateLabel(event.date)}</time><span>${event.records.length} 个品牌</span></div>
    ${renderEventRecords(event)}
    </div>
  </article>`).join('') || '<p class="notice">暂无事件记录。</p>'}</div>`;
}

function renderAbout(database) {
  const databaseUrl = offline ? URL.createObjectURL(new Blob([JSON.stringify(database, null, 2)], { type: 'application/json' })) : 'database/blacklist.json';
  const licenseUrl = offline ? URL.createObjectURL(new Blob([offline.license], { type: 'text/plain;charset=utf-8' })) : 'LICENSE';
  main.innerHTML = `<section class="page-heading"><h1>收录说明</h1><p>了解档案来源、日期口径和分类方式。</p></section>
  <section class="panel about">
    <h2>数据来源</h2>
    <p>本页使用 PHDSX 项目压缩包中品牌黑名单栏目随附的数据库快照。快照日期为 <time>${escape(formattedSnapshot(database.updatedAt))}</time>，每条档案的详情页附有库内原始记录、存档截图与来源链接。</p>
    <h2>阅读口径</h2>
    <p>展示标题按原档案的定性概括。原标题、收录原因、摘要、事件经过和处理结果可在详情页查阅。</p>
    <p>事件日期可能对应活动上线、首次报道或截图公开传播的时间。资料给出日期说明时，详情页会一并展示。收录日期指该条记录进入原数据库的日期。</p>
    <h2>关联事件</h2><p>拥有相同事件标识的记录归为同一事件，其余记录各自计为一起事件。截图总数按不同的存档文件统计。</p>
    <div class="about-links"><a class="inline-link" href="${databaseUrl}" download="blacklist.json">下载数据库 JSON${icons('arrow')}</a><a class="inline-link" href="${licenseUrl}">许可协议${icons('external')}</a></div>
  </section>`;
}

function returnLink() {
  const from = queries.get('from');
  if (from === 'events') return urlFor({ view: 'events', ...(queries.get('event') ? { event: queries.get('event') } : {}) });
  const params = new URLSearchParams(queries);
  params.delete('id');
  params.delete('from');
  if (from === 'records') params.set('view', 'records');
  return urlFor(params);
}

const paragraphs = value => String(value || '').split(/\n\s*\n/).filter(Boolean).map(part => `<p>${escape(part)}</p>`).join('');

function renderDetail(record, records) {
  if (!record) {
    main.innerHTML = '<section class="page-heading"><h1>档案未找到</h1><p>请检查链接，或从品牌档案重新查找。</p><a class="inline-link" href="?view=records">返回品牌档案</a></section>';
    return;
  }
  document.title = `${record.name} · 品牌黑名单数据库`;
  const related = record.eventId ? records.filter(other => other.eventId === record.eventId && other.id !== record.id) : [];
  const files = imagesFor(record);
  const sources = sourcesFor(record);
  const timeline = [...(record.timeline || [])].sort((a, b) => a.date.localeCompare(b.date));
  const backLabel = queries.get('from') === 'events' ? '返回关联事件' : '返回品牌档案';
  const badge = record.reason?.secondary || record.reason?.primary;
  const hasShortTitle = shortTitles.has(record.eventTitle);
  main.innerHTML = `<a class="inline-link back-link" href="${returnLink()}">${icons('left')}${backLabel}</a>
    <section class="detail-hero">
      <div><h1>${escape(record.name)}</h1><p>${escape(displayTitle(record))}</p></div>
      ${badge ? `<span class="reason-chip" title="${escape(reasonsFor(record))}">${escape(badge)}</span>` : ''}
    </section>
    <div class="detail-layout">
      <div class="detail-main">
        <section class="panel"><h2>事件摘要</h2>${paragraphs(record.summary)}</section>
        ${timeline.length ? `<section class="panel"><h2>事件时间线 <span>· 原档案</span></h2>
          <ol class="timeline">${timeline.map(item => `<li><time>${dateLabel(item.date)}</time><h3>${escape(item.title)}</h3>${paragraphs(item.description)}</li>`).join('')}</ol>
        </section>` : ''}
        ${files.length ? `<section class="panel" id="evidence"><h2>存档截图 <span>· ${files.length} 张</span></h2>
          <div class="evidence-grid">${files.map((image, index) => `<figure><button type="button" data-image="${index}" aria-label="放大截图 ${index + 1}：${escape(image.alt)}">
            <img src="${imageUrl(image)}" alt="${escape(image.alt)}" loading="lazy"></button><figcaption>${escape(image.caption || image.alt)}</figcaption></figure>`).join('')}</div>
        </section>` : ''}
        <details class="panel original"><summary>查看${hasShortTitle ? '原标题、' : ''}详细经过与处理结果${icons('down')}</summary>
          ${hasShortTitle ? `<h3>档案原标题</h3><p>${escape(record.eventTitle)}</p><h3>详细经过</h3>` : ''}
          ${(record.details || []).map(paragraphs).join('')}
          ${record.resolution ? `<h3>原档案记录的处理结果</h3>${paragraphs(record.resolution)}` : ''}
        </details>
      </div>
      <aside class="detail-side" aria-label="档案附录">
        <section class="panel"><h2>收录信息</h2><dl class="facts">
          <div><dt>国家 / 地区</dt><dd>${escape(record.country || '未记录')}</dd></div>
          <div><dt>品牌品类</dt><dd>${escape(tagsFor(record) || '未分类')}</dd></div>
          <div><dt>收录原因</dt><dd>${escape(reasonsFor(record) || '未记录')}</dd></div>
          <div><dt>事件日期</dt><dd><time>${dateLabel(record.eventDate)}</time>${record.eventDateNote ? `<small>${escape(record.eventDateNote)}</small>` : ''}</dd></div>
          <div><dt>收录日期</dt><dd><time>${dateLabel(record.listedAt)}</time></dd></div>
          ${record.aliases?.length ? `<div><dt>原库别名</dt><dd>${escape(record.aliases.join('、'))}</dd></div>` : ''}
        </dl></section>
        <section class="panel" id="sources"><h2>原始来源 <span>· ${sources.length} 条</span></h2>
          ${sources.length ? `<ul class="source-list">${sources.map(source => {
            const url = sourceUrl(source);
            return `<li><a href="${escape(url.href)}" target="_blank" rel="noopener noreferrer"><span>${escape(source.label || url.hostname)}<small>${escape(url.hostname)}</small></span>${icons('external')}</a></li>`;
          }).join('')}</ul>` : '<p>原数据库未附来源链接。</p>'}</section>
        ${related.length ? `<section class="panel"><h2>同事件品牌 <span>· ${related.length} 个</span></h2>
          <div class="event-brands">${related.map(other => `<a href="${urlFor({ id: other.id, ...Object.fromEntries([...queries].filter(([key]) => key !== 'id')) })}">${escape(other.name)}${icons('external')}</a>`).join('')}</div>
          <a class="inline-link" href="${relatedUrl(record.eventId)}">查看整个事件${icons('arrow')}</a>
        </section>` : ''}
      </aside>
    </div>`;
  document.querySelector('#evidence')?.addEventListener('click', event => {
    const button = event.target.closest('[data-image]');
    if (!button) return;
    const image = files[Number(button.dataset.image)];
    lightbox.innerHTML = `<div class="lightbox-content">
      <form method="dialog"><button class="lightbox-close" aria-label="关闭截图" autofocus>${icons('close')}</button></form>
      <img src="${imageUrl(image)}" alt="${escape(image.alt)}">
      <p>${escape(image.caption || image.alt)} <a href="${imageUrl(image)}" ${offline ? `download="${escape(image.src.split('/').at(-1))}"` : 'target="_blank" rel="noopener"'}>${offline ? '下载原图' : '打开原图'}${icons('external')}</a></p>
    </div>`;
    lightbox.showModal();
  });
}

lightbox.addEventListener('click', event => {
  if (event.target === lightbox) lightbox.close();
});

document.querySelector('#about-link').insertAdjacentHTML('afterbegin', icons('info'));
document.querySelector('.identity').setAttribute('href', home);

try {
  const database = offline ? offline.database : await readDatabase();
  const records = database.records.filter(record => !record.isDemo);
  const events = groupEvents(records);
  document.querySelector('#side-date').textContent = formattedSnapshot(database.updatedAt);
  renderNav(records);
  if (id) renderDetail(records.find(record => record.id === id), records);
  else if (view === 'about') renderAbout(database);
  else if (view === 'events') renderEvents(events);
  else {
    main.innerHTML = view === 'overview' ? overview(records, events) : '';
    renderDirectory(records);
  }
  if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
} catch (error) {
  console.error(error);
  renderNav([]);
  document.querySelector('#side-date').textContent = '读取失败';
  main.innerHTML = '<section class="empty load-error"><h1>无法读取档案</h1><p>请重新加载页面。本地使用时，请通过管理服务或静态服务器打开。</p><button type="button" class="text-button">重新加载</button></section>';
  main.querySelector('button').addEventListener('click', () => location.reload());
} finally {
  main.removeAttribute('aria-busy');
}

async function readDatabase() {
  const response = await fetch('./database/blacklist.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Database HTTP ${response.status}`);
  return response.json();
}
