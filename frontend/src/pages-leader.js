import {
  APPROVALS,
  EVENTS,
  LEADER_STATS,
  PERFORMANCE,
  RISKS,
  TASKS,
} from "./data.js";
import {
  escapeHtml,
  pageHead,
  priorityBadge,
  priorityStrip,
  riskRows,
  statCards,
  statusPill,
} from "./ui.js";
import { api } from "./api.js";

function leaderCommandDeck() {
  const bars = [42, 68, 55, 82, 64, 91, 73, 86, 61, 77];
  const events = EVENTS.slice(0, 4);
  return `
    <section class="leader-command-deck" aria-label="全域态势综合指挥大屏">
      <aside class="leader-cc-side left">
        <article class="card cc-panel cc-overview-panel">
          <div class="cc-panel-title"><span>闭环任务构成</span><b>实时</b></div>
          <div class="cc-overview-body">
            <svg class="cc-ring" viewBox="0 0 150 150" aria-label="闭环任务构成环形图">
              <circle cx="75" cy="75" r="50" class="cc-ring-track"></circle>
              <circle cx="75" cy="75" r="50" class="cc-ring-seg seg-a" stroke-dasharray="142 172"></circle>
              <circle cx="75" cy="75" r="50" class="cc-ring-seg seg-b" stroke-dasharray="88 226" stroke-dashoffset="-142"></circle>
              <circle cx="75" cy="75" r="50" class="cc-ring-seg seg-c" stroke-dasharray="60 254" stroke-dashoffset="-230"></circle>
              <text x="75" y="72" text-anchor="middle" class="cc-ring-value">92%</text>
              <text x="75" y="91" text-anchor="middle" class="cc-ring-label">闭环率</text>
            </svg>
            <div class="cc-overview-legend">
              <span><i class="cc-dot cyan"></i>已结项 <b>45</b></span>
              <span><i class="cc-dot green"></i>复检确认 <b>28</b></span>
              <span><i class="cc-dot orange"></i>整改中 <b>17</b></span>
            </div>
          </div>
        </article>

        <article class="card cc-panel cc-bar-panel">
          <div class="cc-panel-title"><span>分时任务活跃度</span><b>今日</b></div>
          <div class="cc-spark-bars" aria-label="分时任务活跃度柱状图">
            ${bars.map((value, index) => `<i style="height:${value}%"><span>${String(index * 2).padStart(2, "0")}</span></i>`).join("")}
          </div>
        </article>

        <article class="card cc-panel cc-mini-grid">
          ${[
            ["巡检覆盖", "18.6", "km²"],
            ["有效影像", "1,248", "张"],
            ["在线设备", "14 / 18", "架"],
            ["待复检", "09", "项"],
          ].map(([label, value, unit]) => `
            <div class="cc-mini-cell">
              <span>${label}</span>
              <strong>${value}<small>${unit}</small></strong>
            </div>
          `).join("")}
        </article>
      </aside>

      <article class="card cc-panel cc-center-map">
        <div class="cc-map-title">
          <div>
            <strong>全域态势 · 城市治理一张图</strong>
            <span>巡检 / 受理 / 派遣 / 整改 / 复检叠加</span>
          </div>
          <div class="cc-map-status">
            <span><i></i>实时连接</span>
            <span>更新 3 秒前</span>
          </div>
        </div>
        <div class="cc-orbit-stage">
          <svg class="cc-orbit-map" viewBox="0 0 760 560" role="img" aria-label="区域市政运行态势地图">
            <defs>
              <radialGradient id="ccGlobeGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0" stop-color="#1d7db3" stop-opacity=".32"/>
                <stop offset=".7" stop-color="#0b3a5d" stop-opacity=".16"/>
                <stop offset="1" stop-color="#06111d" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <circle cx="380" cy="280" r="224" fill="url(#ccGlobeGlow)" class="cc-orbit-base"></circle>
            <g class="cc-orbit-grid">
              <circle cx="380" cy="280" r="214"></circle>
              <circle cx="380" cy="280" r="176"></circle>
              <circle cx="380" cy="280" r="128" stroke-dasharray="5 8"></circle>
              <ellipse cx="380" cy="280" rx="214" ry="82"></ellipse>
              <ellipse cx="380" cy="280" rx="92" ry="214"></ellipse>
              <path d="M166 280H594M380 66V494"></path>
              <path d="M224 145C314 202 446 202 536 145M224 415C314 358 446 358 536 415"></path>
            </g>
            <g class="cc-orbit-zone">
              <path d="M266 176 384 132 488 184 524 286 466 380 336 404 232 328Z"></path>
              <path d="M300 220 392 194 452 244 430 330 344 354 278 300Z"></path>
              <path d="M350 250 408 236 430 288 390 324 338 300Z"></path>
            </g>
            <g class="cc-orbit-routes">
              <path d="M206 322C282 248 340 246 382 282S476 360 548 284"></path>
              <path d="M262 168C330 220 408 226 492 196S544 184 574 226"></path>
              <path d="M250 384C330 340 430 340 512 390"></path>
              <path d="M382 100C368 170 372 220 382 282S394 414 380 468"></path>
            </g>
            <g class="cc-orbit-pins">
              <g transform="translate(382 282)" class="cc-pin danger"><circle r="18"></circle><circle r="7"></circle></g>
              <g transform="translate(276 324)" class="cc-pin orange"><circle r="13"></circle><circle r="5"></circle></g>
              <g transform="translate(498 214)" class="cc-pin cyan"><circle r="13"></circle><circle r="5"></circle></g>
              <g transform="translate(462 374)" class="cc-pin green"><circle r="13"></circle><circle r="5"></circle></g>
              <g transform="translate(236 184)" class="cc-pin cyan"><circle r="11"></circle><circle r="4"></circle></g>
            </g>
            <g class="cc-orbit-labels">
              <g transform="translate(392 274)"><rect x="14" y="-20" width="148" height="42"></rect><text x="25" y="-3">中心城区 · 任务 18</text><text x="25" y="14" class="warn">S0 紧急 2 项</text></g>
              <g transform="translate(210 340)"><rect x="-34" y="-15" width="122" height="34"></rect><text x="-24" y="6">北城片区 · 12</text></g>
              <g transform="translate(510 186)"><rect x="-8" y="-15" width="132" height="34"></rect><text x="2" y="6">东城片区 · 09</text></g>
              <g transform="translate(476 388)"><rect x="-4" y="-15" width="134" height="34"></rect><text x="6" y="6">产业园区 · 07</text></g>
            </g>
          </svg>
          <div class="cc-map-kpis">
            <span><b>42</b>任务总数</span>
            <span><b>17</b>待受理</span>
            <span><b>26</b>整改中</span>
            <span><b>09</b>待复检</span>
            <span><b>11</b>今日结项</span>
          </div>
        </div>
        <div class="cc-map-footer">
          <button type="button" class="active">全域</button>
          <button type="button">重点片区</button>
          <span>巡检航线 36 · 禁飞区 08 · 风险点 12</span>
        </div>
      </article>

      <aside class="leader-cc-side right">
        <article class="card cc-panel cc-gauges-panel">
          ${[
            ["546", "运行任务", 82, "cyan"],
            ["642", "闭环工单", 91, "green"],
            ["457", "有效影像", 76, "blue"],
          ].map(([value, label, percent, tone]) => `
            <div class="cc-gauge">
              <div class="cc-gauge-ring ${tone}" style="--percent:${percent}">
                <strong>${value}</strong>
              </div>
              <span>${label}</span>
            </div>
          `).join("")}
        </article>

        <article class="card cc-panel cc-group-bars">
          <div class="cc-panel-title"><span>部门处置对比</span><b>本周</b></div>
          <div class="cc-group-legend"><span><i class="cyan"></i>受理</span><span><i class="green"></i>结项</span></div>
          <div class="cc-group-bars-body">
            ${[78, 64, 91, 57, 83].map((value, index) => `
              <div class="cc-group-column">
                <i class="bar-a" style="height:${value}%"></i>
                <i class="bar-b" style="height:${Math.max(28, value - 18)}%"></i>
                <span>${["城管", "市政", "排水", "交通", "环卫"][index]}</span>
              </div>
            `).join("")}
          </div>
        </article>

        <article class="card cc-panel cc-event-panel">
          <div class="cc-panel-title"><span>最新任务动态</span><b>实时</b></div>
          <div class="cc-event-list">
            ${events.map((event, index) => `
              <div class="cc-event-row">
                <i class="${["danger", "orange", "cyan", "green"][index]}"></i>
                <span><b>${escapeHtml(event.title)}</b><small>${escapeHtml(event.region)} · ${escapeHtml(event.source)}</small></span>
                <em>${escapeHtml(event.priority)}</em>
              </div>
            `).join("")}
          </div>
        </article>
      </aside>
    </section>
  `;
}

function leaderChartsMarkup() {
  const trendA = "10,142 94,124 178,132 262,96 346,108 430,72 514,84 598,48";
  const trendB = "10,166 94,156 178,150 262,138 346,144 430,120 514,112 598,96";
  return `
    <section class="leader-chart-grid" aria-label="全域态势多样化统计">
      <article class="card leader-chart-card">
        <div class="card-head">
          <div class="card-title">任务闭环构成</div>
          <span class="card-extra">实时结构</span>
        </div>
        <div class="card-body leader-chart-body">
          <svg class="leader-donut" viewBox="0 0 160 160" aria-label="任务闭环构成环形图">
            <circle cx="80" cy="80" r="54" class="donut-track"></circle>
            <circle cx="80" cy="80" r="54" class="donut-segment donut-a" stroke-dasharray="152 188"></circle>
            <circle cx="80" cy="80" r="54" class="donut-segment donut-b" stroke-dasharray="94 246" stroke-dashoffset="-152"></circle>
            <circle cx="80" cy="80" r="54" class="donut-segment donut-c" stroke-dasharray="58 282" stroke-dashoffset="-246"></circle>
            <text x="80" y="76" text-anchor="middle" class="donut-value">92%</text>
            <text x="80" y="98" text-anchor="middle" class="donut-label">综合闭环</text>
          </svg>
          <div class="leader-chart-legend">
            <span><i class="legend-dot cyan"></i>已结项 45</span>
            <span><i class="legend-dot green"></i>复检确认 28</span>
            <span><i class="legend-dot orange"></i>整改中 17</span>
          </div>
        </div>
      </article>

      <article class="card leader-chart-card leader-trend-card">
        <div class="card-head">
          <div class="card-title">七日受理与结项趋势</div>
          <span class="card-extra">近 7 日</span>
        </div>
        <div class="card-body leader-chart-body leader-chart-wide">
          <svg class="leader-line-chart" viewBox="0 0 608 196" preserveAspectRatio="none" aria-label="七日受理与结项趋势折线图">
            <g class="chart-grid-lines">
              <path d="M10 32H598M10 72H598M10 112H598M10 152H598"/>
            </g>
            <polyline points="${trendA}" class="trend-line trend-a"></polyline>
            <polyline points="${trendB}" class="trend-line trend-b"></polyline>
            <g class="trend-points trend-a-points">
              <circle cx="10" cy="142" r="4"></circle><circle cx="94" cy="124" r="4"></circle>
              <circle cx="178" cy="132" r="4"></circle><circle cx="262" cy="96" r="4"></circle>
              <circle cx="346" cy="108" r="4"></circle><circle cx="430" cy="72" r="4"></circle>
              <circle cx="514" cy="84" r="4"></circle><circle cx="598" cy="48" r="4"></circle>
            </g>
            <g class="trend-points trend-b-points">
              <circle cx="10" cy="166" r="4"></circle><circle cx="94" cy="156" r="4"></circle>
              <circle cx="178" cy="150" r="4"></circle><circle cx="262" cy="138" r="4"></circle>
              <circle cx="346" cy="144" r="4"></circle><circle cx="430" cy="120" r="4"></circle>
              <circle cx="514" cy="112" r="4"></circle><circle cx="598" cy="96" r="4"></circle>
            </g>
          </svg>
          <div class="leader-chart-legend trend-legend">
            <span><i class="legend-dot cyan"></i>受理任务</span>
            <span><i class="legend-dot green"></i>完成结项</span>
          </div>
        </div>
      </article>

      <article class="card leader-chart-card">
        <div class="card-head">
          <div class="card-title">重点领域健康度</div>
          <span class="card-extra">综合指数</span>
        </div>
        <div class="card-body leader-domain-list">
          ${[
            ["排水防涝", 91, "cyan"],
            ["市政设施", 84, "green"],
            ["市容环卫", 78, "orange"],
            ["交通设施", 72, "cyan"],
            ["城管秩序", 88, "green"],
          ].map(([name, score, tone]) => `
            <div class="domain-row">
              <span>${name}</span>
              <div class="domain-track"><i class="${tone}" style="width:${score}%"></i></div>
              <strong>${score}</strong>
            </div>
          `).join("")}
        </div>
      </article>
    </section>
  `;
}

function leaderDashboard() {
  return `
    ${pageHead(
      "全域态势",
      "统览区域市政运行、巡检、群众上报、整改与复检闭环；遇到危急情况可直接向受理部门下达紧急任务。",
      `<button class="secondary-btn" data-action="export-report">导出日报</button>
       <button class="primary-btn" data-action="create-task">下达紧急任务</button>`,
    )}
    ${leaderCommandDeck()}
    ${statCards(LEADER_STATS)}
    ${priorityStrip([
      { code: "S0", count: 2, note: "立即响应 · 其中 1 项剩 42 分钟" },
      { code: "S1", count: 4, note: "原则上当日处置 · 2 项待复核" },
      { code: "S2", count: 7, note: "24 小时内安排 · 3 项整改中" },
      { code: "S3", count: 12, note: "按计划安排 · 无紧急时限" },
    ])}
    ${leaderChartsMarkup()}
    <div class="page-note" style="margin-bottom:14px">
      <strong>指挥边界：</strong>总监督部门负责全局态势、重点督办和紧急任务下达；普通任务仍由受理部门审理、派遣部门调度，飞手与整改部门分别执行。
    </div>
    <div class="dashboard-grid">
      <section class="card">
        <div class="card-head">
          <div>
            <div class="card-title">高风险事项督办</div>
            <div class="card-extra">按风险等级和剩余时限排序</div>
          </div>
          <button class="link-btn" data-route="leader-risks">查看全部</button>
        </div>
        <div class="card-body">
          <div class="risk-list">
            ${RISKS.slice(0, 5)
              .map(
                (risk) => `
                  <article class="risk-item">
                    ${priorityBadge(risk.priority)}
                    <div class="risk-main">
                      <strong>${escapeHtml(risk.title)}</strong>
                      <span>${escapeHtml(risk.region)} · ${escapeHtml(risk.department)} · ${escapeHtml(risk.status)}</span>
                    </div>
                    <div class="risk-right">
                      <strong>${escapeHtml(risk.deadline)}</strong>
                      <span>${escapeHtml(risk.time)}</span>
                    </div>
                  </article>
                `,
              )
              .join("")}
          </div>
        </div>
      </section>
      <div class="stack">
        <section class="card">
          <div class="card-head">
            <div class="card-title">部门处置负荷</div>
            <span class="card-extra">本周</span>
          </div>
          <div class="card-body">
            <div class="bar-chart">
              ${PERFORMANCE.departments
                .map(
                  (item) => `
                    <div class="bar-group">
                      <div class="bar" style="height:${item.load}%"></div>
                      <span>${escapeHtml(item.name)}</span>
                    </div>
                  `,
                )
                .join("")}
            </div>
            <div class="mini-kpi-line">
              <span>高风险事件按期处置率</span>
              <strong>88.4%</strong>
            </div>
          </div>
        </section>
        <section class="card">
          <div class="card-head">
            <div class="card-title">闭环卡点</div>
            <span class="card-extra">实时</span>
          </div>
          <div class="card-body">
            <div class="progress-row warning">
              <div class="progress-head"><span>待复核事件（8）</span><strong>22 min</strong></div>
              <div class="progress-track"><i style="width:68%"></i></div>
            </div>
            <div class="progress-row warning">
              <div class="progress-head"><span>超期工单（2）</span><strong>需关注</strong></div>
              <div class="progress-track"><i style="width:36%"></i></div>
            </div>
            <div class="progress-row good">
              <div class="progress-head"><span>复检同视角成功率</span><strong>86.4%</strong></div>
              <div class="progress-track"><i style="width:86.4%"></i></div>
            </div>
          </div>
        </section>
      </div>
    </div>
    <section class="card leader-closure-card">
      <div class="card-head">
        <div>
          <div class="card-title">闭环成效概览</div>
          <div class="card-extra">已并入治理驾驶舱，不再设置独立功能入口</div>
        </div>
        <button class="link-btn" data-action="export-report">导出完整报告</button>
      </div>
      <div class="card-body">
        <section class="stat-grid leader-outcome-stats">
          <article class="stat-card green"><div class="stat-label"><span>本周闭环率</span><span class="stat-icon">闭</span></div><div class="stat-value">92.6<small>%</small></div><div class="stat-note">目标值 90%</div></article>
          <article class="stat-card orange"><div class="stat-label"><span>超期率</span><span class="stat-icon">超</span></div><div class="stat-value">4.1<small>%</small></div><div class="stat-note">较上周下降 1.2%</div></article>
          <article class="stat-card blue"><div class="stat-label"><span>平均闭环时长</span><span class="stat-icon">时</span></div><div class="stat-value">6.8<small>h</small></div><div class="stat-note">中位数 5.2h</div></article>
          <article class="stat-card red"><div class="stat-label"><span>待复检点位</span><span class="stat-icon">检</span></div><div class="stat-value">3<small>项</small></div><div class="stat-note">含 1 项 S0</div></article>
        </section>
        <div class="dashboard-grid equal">
          <section>
            <div class="leader-subhead">分阶段处理时延 <span>中位数</span></div>
            ${PERFORMANCE.stages
              .map(
                (stage, index) => `
                  <div class="progress-row ${index === 2 ? "warning" : "good"}">
                    <div class="progress-head"><span>${escapeHtml(stage.label)}</span><strong>${escapeHtml(stage.value)}</strong></div>
                    <div class="progress-track"><i style="width:${stage.percent}%"></i></div>
                  </div>
                `,
              )
              .join("")}
          </section>
          <section>
            <div class="leader-subhead">部门闭环情况 <span>本周</span></div>
            ${PERFORMANCE.departments
              .map(
                (item) => `
                  <div class="progress-row ${item.load > 75 ? "warning" : "good"}">
                    <div class="progress-head"><span>${escapeHtml(item.name)} · 已闭环 ${item.closed}</span><strong>${item.load}%</strong></div>
                    <div class="progress-track"><i style="width:${item.load}%"></i></div>
                  </div>
                `,
              )
              .join("")}
          </section>
        </div>
      </div>
    </section>
  `;
}

function leaderEmergency() {
  const emergencies = TASKS
    .filter((task) => task.priority === "S0" || /紧急|领导/.test(`${task.source}${task.title}`))
    .slice(0, 12);
  return `
    ${pageHead(
      "紧急任务",
      "紧急任务以 S0 直达受理部门置顶审理，并推动优先派遣、整改和复检闭环。",
      `<button class="primary-btn" data-action="create-task">新建紧急任务</button>`,
    )}
    <div class="page-note" style="margin-bottom:14px">
      <strong>下达路径：</strong>总监督部门填写任务标题、位置、门类和处置要求 → 受理部门优先审理 → 派遣部门快速调度 → 整改部门处置 → 飞手复检 → 结项。
    </div>
    <section class="card">
      <div class="card-head">
        <div class="card-title">紧急任务记录</div>
        <span class="card-extra">S0 优先通道</span>
      </div>
      <div class="card-body">
        <div class="risk-list">
          ${emergencies.length ? emergencies.map((task) => `
            <article class="risk-item">
              ${priorityBadge("S0")}
              <div class="risk-main">
                <strong>${escapeHtml(task.title)}</strong>
                <span>${escapeHtml(task.id)} · ${escapeHtml(task.source)} · ${escapeHtml(task.region)}</span>
              </div>
              <div class="risk-right">
                <strong>${escapeHtml(task.owner || "受理部门")}</strong>
                <span>${escapeHtml(task.status)}</span>
              </div>
            </article>
          `).join("") : '<div class="empty-state">暂无紧急任务记录</div>'}
        </div>
      </div>
    </section>
  `;
}

function leaderApplications() {
  return `
    ${pageHead(
      "账号审核",
      "工作人员注册采用申请审核制。申请人提交账号、身份、部门和申请说明后，必须由总监督部门审核通过才能登录。",
      `<span class="status-pill status-blue" id="staff-application-count">正在读取</span>`,
    )}
    <div class="page-note" style="margin-bottom:14px">
      <strong>安全机制：</strong>密码在申请阶段即使用随机盐哈希保存；审核通过前账号保持停用状态，不能建立登录会话。驳回后账号仍不可登录。
    </div>
    <section class="card">
      <div class="card-head">
        <div class="card-title">待审核申请</div>
        <span class="card-extra">总监督部门复核身份与责任部门</span>
      </div>
      <div class="card-body" id="staff-application-list">
        <div class="empty-state">正在加载工作人员账号申请…</div>
      </div>
    </section>
  `;
}

function leaderRisks() {
  return `
    ${pageHead(
      "重点督办",
      "聚焦 S0/S1 高风险事项、处理卡点、责任部门与剩余时限。",
      `<button class="primary-btn" data-action="escalate-risk">批量催办</button>`,
    )}
    <form class="toolbar" id="risk-filter-form">
      <div class="toolbar-group">
        <div class="search-box"><span>⌕</span><input id="risk-search-input" aria-label="搜索风险事项" placeholder="搜索事件编号、名称或区域" /></div>
        <select class="filter-select" id="risk-priority-filter" aria-label="风险等级">
          <option value="">全部等级</option>
          <option value="S0">S0 高风险紧急</option>
          <option value="S1">S1 较高优先级</option>
          <option value="S2">S2 计划性维护</option>
          <option value="S3">S3 常态化治理</option>
        </select>
        <select class="filter-select" id="risk-department-filter" aria-label="责任部门">
          <option value="">全部部门</option>
          <option value="城管">城管</option>
          <option value="市政">市政</option>
          <option value="排水">排水</option>
          <option value="交通">交通</option>
          <option value="环卫">环卫</option>
        </select>
      </div>
      <div class="toolbar-group">
        <button class="secondary-btn" type="submit">查询</button>
        <button class="ghost-btn" type="button" data-action="reset-risk-filters">重置</button>
      </div>
    </form>
    <section class="card">
      <div class="card-head">
        <div class="card-title">风险事项清单</div>
        <span class="card-extra" id="risk-result-count">共 ${RISKS.length} 条，S0/S1 默认置顶</span>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>等级</th>
              <th>事件</th>
              <th>区域</th>
              <th>责任部门</th>
              <th>处置状态</th>
              <th>时限</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody id="risk-table-body">${riskRows(RISKS)}</tbody>
        </table>
      </div>
    </section>
  `;
}

function leaderApprovals() {
  return `
    ${pageHead(
      "重大审批",
      "点击事项查看完整说明、前后对比图片、处置信息与审批时间线。",
      `<span class="status-pill status-blue">3 项待审批</span>`,
    )}
    <section class="card" style="margin-bottom:16px">
      <div class="card-body">
        <div class="page-note">
          <strong>审批边界：</strong>总监督部门确认“是否执行、由谁负责、何时闭环”；航线由飞手设计，系统进行禁飞区、建筑、电量等约束校验。
        </div>
      </div>
    </section>
    <div class="approval-grid">
      ${APPROVALS.map(
        (item) => `
          <article class="approval-card approval-card-clickable" data-action="open-approval" data-id="${escapeHtml(item.id)}" tabindex="0" role="button">
            <div class="approval-top">
              ${priorityBadge(item.priority, true)}
              ${statusPill(item.type, "blue")}
            </div>
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.desc)}</p>
            <div class="approval-meta">
              <span>${escapeHtml(item.requester)} · ${escapeHtml(item.time)}</span>
              <button class="primary-btn" data-action="open-approval" data-id="${escapeHtml(item.id)}">查看详情</button>
            </div>
          </article>
        `,
      ).join("")}
    </div>
  `;
}

const pages = {
  "leader-dashboard": leaderDashboard,
  "leader-risks": leaderRisks,
  "leader-approvals": leaderApprovals,
  "leader-applications": leaderApplications,
  "leader-emergency": leaderEmergency,
};

export function renderLeaderPage(pageId) {
  return (pages[pageId] || leaderDashboard)();
}

export function mountLeaderPage(pageId, { notify } = {}) {
  if (pageId !== "leader-applications") return;
  const list = document.querySelector("#staff-application-list");
  const count = document.querySelector("#staff-application-count");
  if (!list) return;

  const escape = escapeHtml;
  const load = async () => {
    try {
      const applications = await api.getStaffApplications("pending");
      if (count) count.textContent = `待审核 ${applications.length} 项`;
      if (!applications.length) {
        list.innerHTML = '<div class="empty-state">当前没有待审核的工作人员账号申请。</div>';
        return;
      }
      list.innerHTML = `
        <div class="staff-application-list">
          ${applications.map((item) => `
            <article class="staff-application-card">
              <div class="staff-application-main">
                <div class="event-side-top">
                  <span class="status-pill status-blue">${escape(item.roleLabel)}</span>
                  <span class="micro-tag">${escape(item.username)}</span>
                </div>
                <h3>${escape(item.name)}</h3>
                <dl>
                  <div><dt>申请身份</dt><dd>${escape(item.roleLabel)}</dd></div>
                  <div><dt>所属部门</dt><dd>${escape(item.department)}</dd></div>
                  <div><dt>申请时间</dt><dd>${escape(new Date(item.createdAt).toLocaleString("zh-CN", { hour12: false }))}</dd></div>
                  <div><dt>申请说明</dt><dd>${escape(item.applyNote || "未填写")}</dd></div>
                </dl>
              </div>
              <div class="staff-application-actions">
                <button class="secondary-btn" type="button" data-staff-application-action="reject" data-id="${escape(item.id)}">驳回申请</button>
                <button class="primary-btn" type="button" data-staff-application-action="approve" data-id="${escape(item.id)}">通过并启用账号</button>
              </div>
            </article>
          `).join("")}
        </div>
      `;
      list.querySelectorAll("[data-staff-application-action]").forEach((button) => {
        button.addEventListener("click", async () => {
          const action = button.dataset.staffApplicationAction;
          const comment = action === "reject"
            ? window.prompt("请输入驳回原因（选填）") || ""
            : "";
          button.disabled = true;
          try {
            await api.reviewStaffApplication(button.dataset.id, action, comment);
            notify?.(action === "approve" ? "账号申请已通过并启用" : "账号申请已驳回", "success");
            await load();
          } catch (error) {
            notify?.(error.message, "error");
            button.disabled = false;
          }
        });
      });
    } catch (error) {
      list.innerHTML = `<div class="empty-state">${escape(error.message)}</div>`;
      notify?.(error.message, "error");
    }
  };
  void load();
}
