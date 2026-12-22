import { handoffMarkup, workOrderHandoff } from "./workspace.js";
import { api } from "./api.js";
import {
  DEPARTMENT_OPTIONS,
  EVENTS,
  OPS_STATS,
  PRIORITY_META,
  RISKS,
  ROI_ITEMS,
  TASKS,
  WORK_ORDERS,
} from "./data.js";
import {
  escapeHtml,
  mapCanvas,
  pageHead,
  priorityBadge,
  slaText,
  statCards,
  statusPill,
  taskRows,
} from "./ui.js";

const mapLayers = [
  {
    id: "MAP-DEMO-CAMPUS",
    name: "校园试飞区演示底图",
    type: "事件底图",
    coordinateSystem: "WGS84 / GCJ-02",
    featureSummary: "本地演示地图",
    status: "已发布",
  },
];

const reviewState = {
  keyword: "",
  priority: "",
  status: "",
  page: 1,
  pageSize: 5,
};

const taskFilterState = {
  keyword: "",
  priority: "",
  status: "",
};

const workOrderFilterState = {
  keyword: "",
  priority: "",
  department: "",
};

function filteredWorkOrders() {
  const keyword = workOrderFilterState.keyword.toLowerCase();
  return WORK_ORDERS.filter((order) => {
    const matchesKeyword =
      !keyword ||
      `${order.id} ${order.title} ${order.department} ${order.owner}`.toLowerCase().includes(keyword);
    return (
      matchesKeyword &&
      (!workOrderFilterState.priority || order.priority === workOrderFilterState.priority) &&
      (!workOrderFilterState.department || order.department === workOrderFilterState.department)
    );
  });
}

function workOrderKanbanMarkup() {
  const columns = [
    { key: "todo", label: "待接单" },
    { key: "doing", label: "整改中" },
    { key: "review", label: "待验收" },
    { key: "closed", label: "已关闭" },
  ];
  const orders = filteredWorkOrders();
  return columns
    .map((column) => {
      const items = orders.filter((order) => order.column === column.key);
      return `
        <section class="kanban-column">
          <div class="kanban-head"><span>${column.label}</span><span class="kanban-count">${items.length}</span></div>
          ${items.map((order) => `
            <article class="kanban-card" data-action="view-workorder" data-id="${escapeHtml(order.id)}" tabindex="0" role="button" aria-label="查看工单 ${escapeHtml(order.id)}">
              <div class="event-side-top">${priorityBadge(order.priority)}${slaText(order.deadline, order.deadlineTone, order.deadlineAt)}</div>
              <h4>${escapeHtml(order.title)}</h4>
              <p>${escapeHtml(order.id)} · ${escapeHtml(order.department)} · ${escapeHtml(order.owner)}</p>
              <div class="card-handoff"><b>${escapeHtml(order.status)}</b><span>当前负责：${escapeHtml(workOrderHandoff(order).owner)}</span><span>下一步：${escapeHtml(workOrderHandoff(order).action)}</span></div>
            </article>
          `).join("") || '<div class="empty-state">暂无工单</div>'}
        </section>
      `;
    })
    .join("");
}

function filteredTasks() {
  const keyword = taskFilterState.keyword.toLowerCase();
  return TASKS.filter((task) => {
    const matchesKeyword =
      !keyword ||
      `${task.id} ${task.title} ${task.region} ${task.owner}`.toLowerCase().includes(keyword);
    return (
      matchesKeyword &&
      (!taskFilterState.priority || task.priority === taskFilterState.priority) &&
      (!taskFilterState.status || task.status === taskFilterState.status)
    );
  });
}

function filteredTaskRows() {
  const items = filteredTasks();
  return items.length
    ? taskRows(items)
    : `<tr><td colspan="8"><div class="empty-state">没有符合当前条件的巡检任务。</div></td></tr>`;
}

function filteredReviewEvents() {
  const keyword = reviewState.keyword.toLowerCase();
  return EVENTS.filter((event) => {
    const matchesKeyword =
      !keyword ||
      `${event.id} ${event.title} ${event.region}`.toLowerCase().includes(keyword);
    const matchesPriority = !reviewState.priority || event.priority === reviewState.priority;
    const matchesStatus = !reviewState.status || event.status === reviewState.status;
    return matchesKeyword && matchesPriority && matchesStatus;
  });
}

function reviewEventListMarkup() {
  const items = filteredReviewEvents();
  const pages = Math.max(1, Math.ceil(items.length / reviewState.pageSize));
  reviewState.page = Math.min(reviewState.page, pages);
  const start = (reviewState.page - 1) * reviewState.pageSize;
  const visible = items.slice(start, start + reviewState.pageSize);
  if (!visible.length) {
    return '<div class="empty-state">没有符合当前条件的事件任务。</div>';
  }
  return `
    <div class="review-event-list">
      ${visible.map((event) => `
        <button type="button" class="review-event-row" data-action="open-event" data-id="${escapeHtml(event.id)}">
          <span>${priorityBadge(event.priority)}</span>
          <span class="review-event-main">
            <strong>${escapeHtml(event.title)}</strong>
            <small>${escapeHtml(event.id)} · ${escapeHtml(event.region)}</small>
          </span>
          <span>${escapeHtml(event.time || "时间待确认")}</span>
          <span>${statusPill(event.status, event.status.includes("验收") ? "green" : event.status.includes("复检") ? "blue" : "orange")}</span>
        </button>
      `).join("")}
    </div>
    <div class="pagination-bar">
      <span>共 ${items.length} 项 · 第 ${reviewState.page}/${pages} 页</span>
      <div>
        <button class="secondary-btn" data-action="review-prev-page" ${reviewState.page <= 1 ? "disabled" : ""}>上一页</button>
        <button class="secondary-btn" data-action="review-next-page" ${reviewState.page >= pages ? "disabled" : ""}>下一页</button>
      </div>
    </div>
  `;
}

function mapLayerRows() {
  return mapLayers
    .map(
      (layer) => `
        <article class="map-layer-row" data-layer-id="${escapeHtml(layer.id)}">
          <span class="map-layer-icon">图</span>
          <div class="map-layer-main">
            <strong>${escapeHtml(layer.name)}</strong>
            <span>${escapeHtml(layer.type)} · ${escapeHtml(layer.coordinateSystem)} · ${escapeHtml(layer.featureSummary)}</span>
          </div>
          ${statusPill(layer.status, layer.status === "已发布" ? "green" : "orange")}
          ${
            layer.status === "待发布"
              ? `<button class="link-btn" data-action="publish-map-layer" data-id="${escapeHtml(layer.id)}">发布图层</button>`
              : `<span class="card-extra">当前事件地图图层</span>`
          }
        </article>
      `,
    )
    .join("");
}

export function refreshMapLayerList() {
  const container = document.querySelector("#map-layer-list");
  if (container) container.innerHTML = mapLayerRows();
}

export function replaceMapLayers(layers) {
  mapLayers.splice(
    0,
    mapLayers.length,
    ...layers.map((layer) => ({
      id: layer.id,
      name: layer.name,
      type: layer.type,
      coordinateSystem: layer.coordinateSystem,
      featureSummary: layer.featureSummary || "待解析要素",
      status: layer.status === "PUBLISHED" ? "已发布" : "待发布",
    })),
  );
  refreshMapLayerList();
}

export function registerImportedMapLayer(layer) {
  mapLayers.unshift({
    id: layer.id,
    name: layer.name,
    type: layer.type,
    coordinateSystem: layer.coordinateSystem,
    featureSummary: layer.featureSummary,
    status: "待发布",
  });
  refreshMapLayerList();
}

export function publishImportedMapLayer(layerId) {
  const layer = mapLayers.find((item) => item.id === layerId);
  if (!layer) return null;
  layer.status = "已发布";
  refreshMapLayerList();
  return layer;
}

function opsDashboard(role = "intake") {
  const isIntake = role !== "dispatch";
  if (isIntake) {
    const stats = [
      { label: "群众报告待审", value: "—", unit: "项", note: "视频/照片先经 AI 初筛，再人工审核", tone: "green", icon: "群" },
      { label: "飞机拍摄报告", value: String(EVENTS.length), unit: "项", note: "巡检与复检影像进入人工审理", tone: "blue", icon: "飞" },
      { label: "复检结果待审", value: String(WORK_ORDERS.filter((item) => item.column === "review").length), unit: "项", note: "整改上传与飞手复检结果", tone: "orange", icon: "复" },
      { label: "已转派遣", value: String(EVENTS.filter((item) => item.status === "已确认").length + TASKS.filter((item) => /受理/.test(item.source)).length), unit: "项", note: "只转交经人工确认可信的任务", tone: "red", icon: "派" },
    ];
    const todos = [
      { route: "ops-citizen-reports", title: "群众报告审理", desc: "视频/照片 → AI 识别 → 人工判断是否可信", meta: "可信转派遣 · 存疑退飞手 · 不合格驳回", tone: "green" },
      { route: "intake-pilot-reports", title: "飞机拍摄报告审理", desc: "飞手巡检影像 → AI 识别 → 人工审核", meta: "查看原始影像、检测结果与来源", tone: "blue" },
      { route: "intake-recheck-review", title: "复检结果审理", desc: "整改部门上传 + 飞手复检影像 → 人工判断", meta: "合格转派遣结项 · 存疑再复检 · 不合格退回整改", tone: "orange" },
      { route: "intake-forwarded", title: "查看已转派遣", desc: "追踪已确认可信并进入派遣环节的任务", meta: "只读追踪，不在受理端结项", tone: "red" },
    ];
    return `
      ${pageHead(
        "受理总工作台",
        "受理部门只做三件事：审理群众报告、审理飞机拍摄报告、审理整改与复检结果，并把可信任务交给派遣部门。",
        `<button class="secondary-btn" data-route="ops-citizen-reports">群众报告</button>
         <button class="primary-btn" data-route="intake-pilot-reports">进入报告审理</button>`,
      )}
      <div class="role-process-strip">
        <span><b>01</b>接收报告 / 复检结果</span><i></i>
        <span><b>02</b>AI 自动识别</span><i></i>
        <span><b>03</b>受理人工审核</span><i></i>
        <span><b>04</b>可信任务转派遣</span>
      </div>
      ${statCards(stats)}
      <div class="dashboard-grid role-workbench-grid">
        <section class="card">
          <div class="card-head">
            <div>
              <div class="card-title">受理核心工作入口</div>
              <div class="card-extra">按流程图重新拆分，不再混用派遣与结项功能</div>
            </div>
          </div>
          <div class="card-body">
            <div class="role-entry-list">
              ${todos.map((item) => `
                <button type="button" class="role-entry-row ${item.tone}" data-route="${item.route}">
                  <span class="role-entry-index"></span>
                  <span class="role-entry-copy">
                    <strong>${escapeHtml(item.title)}</strong>
                    <small>${escapeHtml(item.desc)}</small>
                  </span>
                  <em>${escapeHtml(item.meta)}</em>
                  <b>进入</b>
                </button>
              `).join("")}
            </div>
          </div>
        </section>
        <div class="stack">
          <section class="card">
            <div class="card-head">
              <div class="card-title">受理审核口径</div>
              <span class="card-extra">唯一判断标准</span>
            </div>
            <div class="card-body">
              <div class="role-rule-list">
                <div><b>可信 / 合格</b><span>转派遣部门继续分派或结项</span></div>
                <div><b>存疑</b><span>退回飞手再次复检</span></div>
                <div><b>不合格 / 无效</b><span>驳回或退回整改部门</span></div>
              </div>
            </div>
          </section>
          <section class="card">
            <div class="card-head">
              <div class="card-title">边界说明</div>
              <span class="card-extra">不属于受理</span>
            </div>
            <div class="card-body">
              <div class="page-note">任务向飞手或整改部门的具体分派、定期巡检设置，以及最终结项，由派遣部门完成；受理部门不保留地图、事件地图和通用流转工单模块。</div>
            </div>
          </section>
        </div>
      </div>
    `;
  }

  const dispatchStats = [
    { label: "待派遣可信任务", value: String(TASKS.filter((item) => ["待分配", "待下发", "待接单"].includes(item.status) || item.owner === "待分配").length), unit: "项", note: "仅接收受理已确认可信的任务", tone: "blue", icon: "派" },
    { label: "整改派单", value: String(WORK_ORDERS.filter((item) => ["todo", "doing"].includes(item.column)).length), unit: "项", note: "城管 / 市政 / 排水 / 交通 / 环卫", tone: "orange", icon: "改" },
    { label: "定期巡检任务", value: String(TASKS.filter((item) => /周期|每日|每周/.test(`${item.type}${item.source}${item.title}`)).length), unit: "项", note: "设置周期并对接飞手执行", tone: "green", icon: "周" },
    { label: "待结项结果", value: String(WORK_ORDERS.filter((item) => item.reviewDecision === "PASS" && item.column !== "closed").length), unit: "项", note: "受理判定合格后由派遣结项", tone: "red", icon: "结" },
  ];
  const dispatchEntries = [
    { route: "dispatch-queue", title: "待派遣任务", desc: "接收受理已确认可信的群众报告与飞机报告", meta: "按性质发整改部门或飞手", tone: "green" },
    { route: "dispatch-periodic", title: "定期巡检", desc: "设置巡检周期、区域和拍摄要求，对接飞手", meta: "周期任务 → 飞手执行", tone: "blue" },
    { route: "dispatch-closure", title: "结项处理", desc: "查看受理判定为合格的结果，由派遣正式结项", meta: "合格 → 结项归档", tone: "orange" },
  ];
  return `
    ${pageHead(
      "派遣总工作台",
      "派遣部门负责接收受理已判定可信的任务，按任务性质分派给整改部门或飞手，设置定期巡检，并对受理判定合格的结果执行结项。",
      `<button class="secondary-btn" data-route="dispatch-periodic">定期巡检</button>
       <button class="primary-btn" data-route="dispatch-queue">处理待派遣任务</button>`,
    )}
    <div class="role-process-strip">
      <span><b>01</b>接收可信任务</span><i></i>
      <span><b>02</b>按性质分类</span><i></i>
      <span><b>03</b>发整改部门 / 飞手</span><i></i>
      <span><b>04</b>合格结果结项</span>
    </div>
    ${statCards(dispatchStats)}
    <div class="dashboard-grid role-workbench-grid">
      <section class="card">
        <div class="card-head">
          <div>
            <div class="card-title">派遣核心工作入口</div>
            <div class="card-extra">不重复审理报告，不维护地图，只负责分派与结项</div>
          </div>
        </div>
        <div class="card-body">
          <div class="role-entry-list">
            ${dispatchEntries.map((item) => `
              <button type="button" class="role-entry-row ${item.tone}" data-route="${item.route}">
                <span class="role-entry-index"></span>
                <span class="role-entry-copy">
                  <strong>${escapeHtml(item.title)}</strong>
                  <small>${escapeHtml(item.desc)}</small>
                </span>
                <em>${escapeHtml(item.meta)}</em>
                <b>进入</b>
              </button>
            `).join("")}
          </div>
        </div>
      </section>
      <div class="stack">
        <section class="card">
          <div class="card-head">
            <div class="card-title">派遣分流规则</div>
            <span class="card-extra">按任务性质</span>
          </div>
          <div class="card-body">
            <div class="role-rule-list">
              <div><b>现场问题 / 整改类</b><span>分派给五类整改部门</span></div>
              <div><b>航拍 / 周期巡检类</b><span>设置为定期任务并对接飞手</span></div>
              <div><b>受理判定合格</b><span>进入结项处理并归档结果</span></div>
            </div>
          </div>
        </section>
        <section class="card">
          <div class="card-head">
            <div class="card-title">与受理部门边界</div>
            <span class="card-extra">避免功能重复</span>
          </div>
          <div class="card-body">
            <div class="page-note">受理部门负责可信性、真实性和三路审理；派遣部门只处理已可信任务的分派、定期巡检设置与合格结项。</div>
          </div>
        </section>
      </div>
    </div>
  `;
}

function opsRoi() {
  return `
    ${pageHead(
      "巡检区域与规则",
      "受理部门定义“检查哪里、检查什么、何时检查”，飞行路径由飞手设计。",
      `<button class="primary-btn" data-action="new-roi">框选新 ROI</button>`,
    )}
    <div class="roi-layout">
      <section class="card">
        <div class="card-head">
          <div class="card-title">重点巡检 ROI</div>
          <select class="filter-select" aria-label="ROI 类型"><option>全部类型</option><option>点状 ROI</option><option>线状 ROI</option><option>面状 ROI</option></select>
        </div>
        <div class="card-body">
          <div class="roi-list">
            ${ROI_ITEMS.map(
              (roi) => `
                <article class="roi-item">
                  <div>
                    <strong>${escapeHtml(roi.name)}</strong>
                    <span>${escapeHtml(roi.id)} · ${escapeHtml(roi.type)} · ${escapeHtml(roi.region)}</span>
                    <span>${escapeHtml(roi.requirement)}</span>
                  </div>
                  <div style="text-align:right">
                    ${priorityBadge(roi.priority)}
                    <button class="link-btn" data-action="edit-roi" data-id="${escapeHtml(roi.id)}" style="display:block;margin-top:8px">编辑</button>
                  </div>
                </article>
              `,
            ).join("")}
          </div>
        </div>
      </section>
      <div class="stack">
        ${mapCanvas({ title: "ROI 框选模式 · 仅定义业务范围" })}
        <section class="card">
          <div class="card-head"><div class="card-title">规则摘要</div><span class="card-extra">当前选中 ROI</span></div>
          <div class="card-body">
            <div class="detail-list">
              <div class="detail-row"><span>风险等级</span><b>${priorityBadge("S0", true)}</b></div>
              <div class="detail-row"><span>巡检周期</span><b>每日 09:30</b></div>
              <div class="detail-row"><span>事件触发</span><b>火灾警情 / 投诉 / 重大活动</b></div>
              <div class="detail-row"><span>复检要求</span><b>现场证据优先；争议或证据不足时按需复检</b></div>
              <div class="detail-row"><span>拍摄要求</span><b>俯视 25m，每个 ROI ≥ 2 张</b></div>
            </div>
          </div>
        </section>
      </div>
    </div>
  `;
}

function opsTasks() {
  return `
    ${pageHead(
      "任务与定期巡检",
      "受理通过的任务进入派遣；常规巡检可设置周期计划并对接飞手，复检任务沿用原区域与拍摄要求。",
      `<button class="primary-btn" data-action="create-task">创建任务</button>`,
    )}
    <div class="page-note" style="margin-bottom:14px">
      <strong>下发规则：</strong>新任务先处于“待下发”且负责人为“待分配”；点击下发后进入现场执行组任务池，飞手接单后进入个人“待飞手规划”。
    </div>
    <div class="toolbar">
      <div class="toolbar-group">
        <div class="search-box"><span>⌕</span><input data-task-keyword aria-label="搜索任务" placeholder="搜索任务编号、名称、区域或负责人" /></div>
        <select class="filter-select" data-task-priority aria-label="筛选任务等级">
          <option value="">全部等级</option><option>S0</option><option>S1</option><option>S2</option><option>S3</option>
        </select>
        <select class="filter-select" data-task-status aria-label="筛选任务状态">
          <option value="">全部状态</option>
          ${[...new Set(TASKS.map((task) => task.status))].map((value) => `<option>${escapeHtml(value)}</option>`).join("")}
        </select>
        <button class="primary-btn" data-action="search-tasks">搜索</button>
        <button class="secondary-btn" data-action="reset-tasks">重置</button>
      </div>
      <span class="card-extra" data-task-result-count>共 ${TASKS.length} 项任务</span>
    </div>
    <section class="card">
      <div class="card-head">
        <div class="card-title">任务列表</div>
        <span class="card-extra">S0 默认置顶</span>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>等级</th>
              <th>任务</th>
              <th>触发来源</th>
              <th>区域 / ROI</th>
              <th>状态</th>
              <th>时限</th>
              <th>负责人</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody data-task-rows>${filteredTaskRows()}</tbody>
        </table>
      </div>
    </section>
  `;
}

function opsEvents() {
  return `
    ${pageHead(
      "地图更新",
      "维护业务底图、禁飞区、限飞区和区域变化信息，导入、预览并发布最新地图图层。",
      `<div class="segmented"><button class="segment active">未闭环</button><button class="segment">今日</button><button class="segment">全部</button></div>`,
    )}
    <div class="event-layout">
      ${mapCanvas({ title: "事件地图 · 可疑与已确认事件" })}
      <div class="event-side-list">
        ${EVENTS.map(
          (event) => `
            <article class="event-side-item" data-action="open-event" data-id="${escapeHtml(event.id)}">
              <div class="event-side-top">
                ${priorityBadge(event.priority)}
                ${statusPill(event.status, event.status.includes("验收") ? "green" : event.status.includes("复检") ? "blue" : "orange")}
              </div>
              <h4>${escapeHtml(event.title)}</h4>
              <p>${escapeHtml(event.id)} · ${escapeHtml(event.source)} · ${escapeHtml(event.time)}</p>
            </article>
          `,
        ).join("")}
      </div>
    </div>
    <section class="card map-import-card" id="map-import-card">
      <div class="card-head">
        <div>
          <div class="card-title">地图与图层导入</div>
          <div class="card-extra">导入后先解析预览，核对文件范围、坐标系和要素数量，再发布到事件地图</div>
        </div>
        ${statusPill("支持预览后发布", "blue")}
      </div>
      <div class="card-body">
        <div class="map-import-requirements" aria-label="地图文件类型和上传要求">
          <div>
            <strong>矢量图层</strong>
            <span><code>.geojson / .json / .kml</code>；SHP 请压缩为 ZIP，且必须包含同名 <code>.shp</code>、<code>.shx</code>、<code>.dbf</code>、<code>.prj</code> 文件。</span>
          </div>
          <div>
            <strong>点位表格</strong>
            <span><code>.csv</code> 必须包含 <code>name</code>、<code>longitude</code>、<code>latitude</code> 列，可选 <code>category</code>、<code>priority</code>、<code>department</code>。</span>
          </div>
          <div>
            <strong>地理影像</strong>
            <span><code>.tif / .tiff</code> 必须带空间参考；<code>.png / .jpg</code> 必须与同名世界文件（如 <code>.jgw / .pgw</code>）一并打包为 ZIP。</span>
          </div>
          <div>
            <strong>统一要求</strong>
            <span>GeoJSON/JSON/KML/CSV 不超过 50 MB，ZIP/GeoTIFF 不超过 200 MB；必须明确选择 WGS84、GCJ-02 或 CGCS2000。不支持加密、损坏或缺少坐标信息的文件，导入后需人工核对范围再发布。</span>
          </div>
        </div>
        <div class="map-import-grid">
          <div class="map-upload-zone" id="map-upload-zone" data-action="select-map-file" tabindex="0" role="button">
            <input id="map-file-input" type="file" accept=".geojson,.json,.kml,.zip,.csv,.tif,.tiff" hidden />
            <span class="map-upload-icon">图</span>
            <strong>选择或拖入地图文件</strong>
            <p>支持 GeoJSON、KML、SHP/影像 ZIP、CSV 和带空间参考的 GeoTIFF</p>
            <button class="secondary-btn" type="button" data-action="select-map-file">选择文件</button>
          </div>
          <div class="map-import-settings">
            <div class="form-grid two">
              <label>地图名称
                <input id="map-layer-name" placeholder="例如：学苑园区正射影像" />
              </label>
              <label>图层用途
                <select id="map-layer-type">
                  <option value="正射影像底图">正射影像底图</option>
                  <option value="事件底图">事件底图</option>
                  <option value="设施资产图层">设施资产图层</option>
                  <option value="ROI 批量导入">ROI 批量导入</option>
                  <option value="建筑与道路图层">建筑与道路图层</option>
                  <option value="安全约束图层">安全约束图层</option>
                </select>
              </label>
              <label>坐标系
                <select id="map-coordinate-system">
                  <option value="WGS84">WGS84（无人机飞控）</option>
                  <option value="GCJ02">GCJ-02（高德显示）</option>
                  <option value="CGCS2000">CGCS2000</option>
                </select>
              </label>
              <label>导入方式
                <select id="map-import-mode">
                  <option value="新图层">新建图层</option>
                  <option value="追加图层">追加到现有图层</option>
                  <option value="替换图层">替换现有图层</option>
                </select>
              </label>
            </div>
            <div class="map-import-actions">
              <button class="secondary-btn" type="button" data-action="preview-map-file">解析并预览</button>
              <button class="primary-btn" type="button" data-action="confirm-map-import">确认导入</button>
            </div>
          </div>
          <aside class="map-import-preview" id="map-import-preview">
            <div class="empty-state">选择地图文件后，在此预览格式、坐标范围、要素数量或影像缩略图。</div>
          </aside>
        </div>
        <div class="map-layer-list-head">
          <div>
            <strong>当前地图图层</strong>
            <span>导入后进入待发布状态，确认坐标与覆盖范围后再发布到事件地图</span>
          </div>
          <button class="link-btn" type="button" data-action="preview-map-file">刷新预览</button>
        </div>
        <div class="map-layer-list" id="map-layer-list">${mapLayerRows()}</div>
      </div>
    </section>
  `;
}

function opsReview() {
  return `
    ${pageHead(
      "受理结果审理",
      "对群众视频、飞机巡检、飞机复检和总监督部门紧急任务进行人工审理；AI 识别仅作辅助，审理结论以人工为准。",
      "",
    )}
    <section class="card event-review-list-card">
      <div class="card-head">
        <div>
          <div class="card-title">全部来源待审队列</div>
          <div class="card-extra">合格转派遣 · 存疑退飞手复检 · 不合格驳回，并保留全链审计</div>
        </div>
      </div>
      <div class="card-body">
        <div class="review-toolbar">
          <input data-review-keyword placeholder="搜索任务标题或编号" aria-label="搜索复核事件" />
          <select data-review-priority aria-label="筛选风险等级">
            <option value="">全部等级</option>
            <option>S0</option><option>S1</option><option>S2</option><option>S3</option>
          </select>
          <select data-review-status aria-label="筛选事件状态">
            <option value="">全部状态</option>
            ${[...new Set(EVENTS.map((event) => event.status))].map((value) => `<option>${escapeHtml(value)}</option>`).join("")}
          </select>
          <button class="primary-btn" data-action="search-review-events">搜索</button>
          <button class="secondary-btn" data-action="reset-review-events">重置</button>
        </div>
        <div id="review-event-list" aria-live="polite">${reviewEventListMarkup()}</div>
      </div>
    </section>
  `;
}

function opsWorkorders() {
  return `
    ${pageHead(
      "整改派遣与流转",
      "按城管、市政设施、排水防涝、交通设施、市容环卫五类责任域派发；整改视频返回受理节点，复检由派遣部门协调。",
      `<button class="primary-btn" data-action="dispatch-workorder">新建派单</button>`,
    )}
    <div class="toolbar">
      <div class="toolbar-group">
        <div class="search-box"><span>⌕</span><input data-workorder-keyword aria-label="搜索整改工单" placeholder="搜索工单编号、名称、部门或负责人" /></div>
        <select class="filter-select" data-workorder-department aria-label="筛选责任部门">
          <option value="">全部部门</option>
          ${[...new Set(WORK_ORDERS.map((order) => order.department))].map((value) => `<option>${escapeHtml(value)}</option>`).join("")}
        </select>
        <select class="filter-select" data-workorder-priority aria-label="筛选工单等级">
          <option value="">全部等级</option><option>S0</option><option>S1</option><option>S2</option><option>S3</option>
        </select>
      </div>
      <div class="toolbar-group toolbar-actions-right">
        <span class="card-extra" data-workorder-result-count>共 ${WORK_ORDERS.length} 项工单</span>
        <button class="primary-btn" data-action="search-workorders">搜索</button>
        <button class="secondary-btn" data-action="reset-workorders">重置</button>
      </div>
    </div>
    <div class="kanban" id="workorder-kanban">${workOrderKanbanMarkup()}</div>
  `;
}

function intakePilotReports() {
  const reports = EVENTS.filter((event) => /视觉识别|巡检|无人机|告警/.test(`${event.source}${event.id}`));
  return `
    ${pageHead(
      "飞机拍摄报告",
      "飞手回传的巡检与复检照片/视频先经过 AI 自动识别，再由受理部门人工审核可信性。可信转派遣，存疑退回飞手复检，不合格驳回。",
      `<button class="secondary-btn" data-route="intake-recheck-review">查看复检结果</button>`,
    )}
    <div class="report-ai-pipeline">
      <span><b>01</b>飞手回传影像</span><i></i>
      <span><b>02</b>AI 识别问题与置信度</span><i></i>
      <span><b>03</b>人工审核可信性</span><i></i>
      <span><b>04</b>可信任务进入派遣</span>
    </div>
    <section class="card event-review-list-card">
      <div class="card-head">
        <div>
          <div class="card-title">飞机拍摄待审报告</div>
          <div class="card-extra">点击任一报告可打开影像、AI 识别和人工审理窗口</div>
        </div>
        <span class="status-pill status-blue">共 ${reports.length} 项</span>
      </div>
      <div class="card-body">
        <div class="review-event-list">
          ${reports.map((event) => `
            <button type="button" class="review-event-row" data-action="open-event" data-id="${escapeHtml(event.id)}">
              <span>${priorityBadge(event.priority)}</span>
              <span class="review-event-main">
                <strong>${escapeHtml(event.title)}</strong>
                <small>${escapeHtml(event.id)} · ${escapeHtml(event.region)} · ${escapeHtml(event.source)}</small>
              </span>
              <span>AI 置信度 ${escapeHtml(event.confidence || "待识别")}</span>
              <span>${statusPill(event.status, event.status.includes("复核") ? "orange" : event.status.includes("验收") ? "green" : "blue")}</span>
            </button>
          `).join("") || '<div class="empty-state">当前没有飞机拍摄报告。</div>'}
        </div>
      </div>
    </section>
  `;
}

function intakeRecheckReview() {
  const reviewOrders = WORK_ORDERS.filter((order) => order.column === "review");
  return `
    <div class="verification-page">
      ${pageHead(
        "复检结果审理",
        "先查看整改部门上传的整改视频，再查看飞手复检回传影像，由受理部门判断：合格转派遣结项、存疑再次退回飞手复检、不合格退回整改部门。",
        `<span class="status-pill status-orange">待审理 ${reviewOrders.length} 项</span>`,
      )}
      <div class="report-ai-pipeline">
        <span><b>01</b>整改部门上传结果</span><i></i>
        <span><b>02</b>飞手复检回传</span><i></i>
        <span><b>03</b>受理人工比对</span><i></i>
        <span><b>04</b>合格交派遣结项</span>
      </div>
      <section class="card verification-task-picker">
        <div class="card-body">
          ${reviewOrders.length ? `
            <label>选择待审理的整改 / 复检结果
              <select data-verification-select>
                ${reviewOrders.map((order) => `<option value="${escapeHtml(order.id)}">${escapeHtml(order.title)} · ${escapeHtml(order.department)} · ${escapeHtml(order.id)}</option>`).join("")}
              </select>
            </label>
          ` : '<div class="empty-state">当前没有待受理部门审理的整改或复检结果。</div>'}
        </div>
      </section>
      <div id="verification-detail" class="verification-detail"></div>
    </div>
  `;
}

function intakeForwarded() {
  const forwardedEvents = EVENTS.filter((event) => /待部门整改|待复检|待验收|已完成/.test(event.status));
  const forwardedTasks = TASKS.filter((task) => /受理|紧急|可信/.test(task.source) || !["待受理", "待分配"].includes(task.status));
  return `
    ${pageHead(
      "已转派遣",
      "这里只展示已经由受理部门判定可信并交给派遣部门的任务，受理部门不再在此重复派单或结项。",
      `<span class="status-pill status-green">已转派遣 ${forwardedEvents.length + forwardedTasks.length} 项</span>`,
    )}
    <div class="dashboard-grid equal">
      <section class="card">
        <div class="card-head">
          <div class="card-title">已确认的飞机拍摄报告</div>
          <span class="card-extra">点击查看原始报告</span>
        </div>
        <div class="card-body">
          <div class="role-entry-list">
            ${forwardedEvents.map((event) => `
              <button type="button" class="role-entry-row blue" data-action="open-event" data-id="${escapeHtml(event.id)}">
                <span class="role-entry-index"></span>
                <span class="role-entry-copy"><strong>${escapeHtml(event.title)}</strong><small>${escapeHtml(event.id)} · ${escapeHtml(event.region)}</small></span>
                <em>可信 · 已转派遣</em><b>查看</b>
              </button>
            `).join("") || '<div class="empty-state">暂无已确认报告。</div>'}
          </div>
        </div>
      </section>
      <section class="card">
        <div class="card-head">
          <div class="card-title">已转派遣任务</div>
          <span class="card-extra">由派遣部门继续处理</span>
        </div>
        <div class="card-body">
          <div class="role-entry-list">
            ${forwardedTasks.slice(0, 8).map((task) => `
              <button type="button" class="role-entry-row green" data-action="open-dispatched-task" data-id="${escapeHtml(task.id)}">
                <span class="role-entry-index"></span>
                <span class="role-entry-copy"><strong>${escapeHtml(task.title)}</strong><small>${escapeHtml(task.id)} · ${escapeHtml(task.source)}</small></span>
                <em>${escapeHtml(task.status)}</em><b>查看</b>
              </button>
            `).join("") || '<div class="empty-state">暂无已转派遣任务。</div>'}
          </div>
        </div>
      </section>
    </div>
  `;
}

function dispatchQueue() {
  const trustedEvents = EVENTS.filter((event) => event.status === "待部门整改");
  const trustedTasks = TASKS.filter((task) => task.owner === "待分配" || ["待下发", "待接单"].includes(task.status));
  return `
    ${pageHead(
      "待派遣任务",
      "这里只接收受理部门已经判定可信的任务。按任务性质分派给五类整改部门，或作为巡检任务交给飞手。",
      `<button class="primary-btn" data-action="dispatch-workorder">新建整改派单</button>`,
    )}
    <div class="report-ai-pipeline">
      <span><b>01</b>受理可信任务</span><i></i>
      <span><b>02</b>判断任务性质</span><i></i>
      <span><b>03</b>整改部门 / 飞手</span><i></i>
      <span><b>04</b>执行并回传结果</span>
    </div>
    <div class="dashboard-grid equal">
      <section class="card">
        <div class="card-head">
          <div class="card-title">群众可信报告待派遣</div>
          <span class="card-extra">受理审核通过后进入</span>
        </div>
        <div class="card-body" id="dispatch-citizen-list"><div class="empty-state">正在读取群众可信报告…</div></div>
      </section>
      <section class="card">
        <div class="card-head">
          <div class="card-title">飞机可信报告待派遣</div>
          <span class="card-extra">直接派发整改部门</span>
        </div>
        <div class="card-body">
          <div class="role-entry-list">
            ${trustedEvents.map((event) => `
              <div class="role-entry-row orange">
                <span class="role-entry-index"></span>
                <span class="role-entry-copy"><strong>${escapeHtml(event.title)}</strong><small>${escapeHtml(event.id)} · ${escapeHtml(event.region)} · ${escapeHtml(event.source)}</small></span>
                <em>${escapeHtml(event.priority)} · 已可信</em>
                <button type="button" class="primary-btn" data-action="dispatch-workorder" data-event-id="${escapeHtml(event.id)}">派发整改</button>
              </div>
            `).join("") || '<div class="empty-state">当前没有待派遣的飞机可信报告。</div>'}
          </div>
        </div>
      </section>
    </div>
    <section class="card" style="margin-top:16px">
      <div class="card-head">
        <div class="card-title">受理转来的巡检 / 紧急任务</div>
        <span class="card-extra">按任务性质分派给飞手或整改部门</span>
      </div>
      <div class="card-body">
        <div class="role-entry-list">
          ${trustedTasks.slice(0, 10).map((task) => `
            <div class="role-entry-row blue">
              <span class="role-entry-index"></span>
              <span class="role-entry-copy"><strong>${escapeHtml(task.title)}</strong><small>${escapeHtml(task.id)} · ${escapeHtml(task.source)} · ${escapeHtml(task.region)}</small></span>
              <em>${escapeHtml(task.priority)} · ${escapeHtml(task.status)}</em>
              <button type="button" class="secondary-btn" data-action="open-dispatched-task" data-id="${escapeHtml(task.id)}">查看</button>
              <button type="button" class="primary-btn" data-action="send-task" data-id="${escapeHtml(task.id)}">交飞手执行</button>
            </div>
          `).join("") || '<div class="empty-state">当前没有待派遣任务。</div>'}
        </div>
      </div>
    </section>
  `;
}

function dispatchPeriodic() {
  const periodicTasks = TASKS.filter((task) => /周期|每日|每周|巡检/.test(`${task.type}${task.source}${task.title}`));
  return `
    ${pageHead(
      "定期巡检",
      "派遣部门设置巡检周期、任务区域和拍摄要求，并对接飞手执行。飞手回传影像后仍由受理部门审核。",
      `<button class="primary-btn" data-action="create-task">设置定期巡检</button>`,
    )}
    <section class="card">
      <div class="card-head">
        <div class="card-title">周期巡检计划</div>
        <span class="card-extra">仅负责计划与飞手对接，不设置地图图层</span>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>等级</th><th>任务</th><th>来源 / 周期</th><th>区域</th><th>状态</th><th>执行人</th><th>操作</th></tr></thead>
          <tbody>
            ${periodicTasks.map((task) => `
              <tr>
                <td>${priorityBadge(task.priority)}</td>
                <td class="title-cell">${escapeHtml(task.title)}</td>
                <td>${escapeHtml(task.type)} · ${escapeHtml(task.source)}</td>
                <td>${escapeHtml(task.region)}</td>
                <td>${statusPill(task.status, task.statusTone)}</td>
                <td>${escapeHtml(task.owner)}</td>
                <td><button class="link-btn" data-action="open-dispatched-task" data-id="${escapeHtml(task.id)}">查看详情</button></td>
              </tr>
            `).join("") || '<tr><td colspan="7"><div class="empty-state">暂无定期巡检计划。</div></td></tr>'}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function dispatchClosure() {
  const pendingClosures = WORK_ORDERS.filter((order) => order.reviewDecision === "PASS" && order.column !== "closed" || order.status?.includes("待结项"));
  const closedOrders = WORK_ORDERS.filter((order) => order.column === "closed");
  return `
    ${pageHead(
      "结项处理",
      "受理部门判定合格的结果进入这里，由派遣部门完成结项、归档并形成处理结果。",
      `<span class="status-pill status-green">待结项 ${pendingClosures.length} 项</span>`,
    )}
    <section class="card">
      <div class="card-head">
        <div class="card-title">待结项结果</div>
        <span class="card-extra">受理合格 → 派遣结项</span>
      </div>
      <div class="card-body">
        <div class="role-entry-list">
          ${pendingClosures.map((order) => `
            <div class="role-entry-row green">
              <span class="role-entry-index"></span>
              <span class="role-entry-copy"><strong>${escapeHtml(order.title)}</strong><small>${escapeHtml(order.id)} · ${escapeHtml(order.department)} · ${escapeHtml(order.owner)}</small></span>
              <em>受理判定：合格</em>
              <button type="button" class="secondary-btn" data-action="view-workorder" data-id="${escapeHtml(order.id)}">查看证据</button>
              <button type="button" class="primary-btn" data-action="dispatch-close" data-id="${escapeHtml(order.id)}">确认结项</button>
            </div>
          `).join("") || '<div class="empty-state">当前没有待结项结果。</div>'}
        </div>
      </div>
    </section>
    <section class="card" style="margin-top:16px">
      <div class="card-head">
        <div class="card-title">已结项归档</div>
        <span class="card-extra">处理结果</span>
      </div>
      <div class="card-body">
        <div class="role-entry-list">
          ${closedOrders.map((order) => `
            <button type="button" class="role-entry-row blue" data-action="view-workorder" data-id="${escapeHtml(order.id)}">
              <span class="role-entry-index"></span>
              <span class="role-entry-copy"><strong>${escapeHtml(order.title)}</strong><small>${escapeHtml(order.id)} · ${escapeHtml(order.department)}</small></span>
              <em>已结项</em><b>查看</b>
            </button>
          `).join("") || '<div class="empty-state">暂无已结项记录。</div>'}
        </div>
      </div>
    </section>
  `;
}

function opsVerification() {
  const reviewOrders = WORK_ORDERS.filter((order) => order.column === "review");
  return `
    <div class="verification-page">
    ${pageHead(
      "复检协调与结项",
      "整改部门提交视频后返回受理节点；派遣部门安排飞手在常规巡检中顺带复检，并根据结果继续整改、再次复检或正式结项。",
      `<span class="status-pill status-orange">待验收 ${reviewOrders.length} 项</span>`,
    )}
    <section class="card verification-task-picker">
      <div class="card-body">
        ${reviewOrders.length ? `
          <label>选择待验收任务
            <select data-verification-select>
              ${reviewOrders.map((order) => `<option value="${escapeHtml(order.id)}">${escapeHtml(order.title)} · ${escapeHtml(order.department)} · ${escapeHtml(order.id)}</option>`).join("")}
            </select>
          </label>
        ` : '<div class="empty-state">当前没有待受理部门验收的整改工单。</div>'}
      </div>
    </section>
    <div id="verification-detail" class="verification-detail"></div>
    </div>
  `;
}

function verificationMedia(items, emptyText) {
  if (!items.length) return `<div class="empty-state">${escapeHtml(emptyText)}</div>`;
  return `<div class="verification-media-grid">${items.map((item) => `
    <figure>
      ${String(item.mimeType || "").startsWith("image/")
        ? `<a href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer"><img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.fileName || "现场证据")}" loading="lazy" /></a>`
        : `<a class="verification-file-link" href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer">打开文件</a>`}
      <figcaption>${escapeHtml(item.fileName || "现场证据")}<span>${escapeHtml(item.captureSource || "现场上传")} · ${escapeHtml(item.capturedAt || item.createdAt || "")}</span></figcaption>
    </figure>
  `).join("")}</div>`;
}

async function renderVerificationDetail(root, workOrderId, notify) {
  if (!root || !workOrderId) return;
  root.innerHTML = '<div class="empty-state">正在加载验收任务与证据…</div>';
  try {
    const order = await api.getWorkOrder(workOrderId);
    const [rectificationEvidence, eventEvidence] = await Promise.all([
      api.getEvidence({ workOrderId }),
      order.eventId ? api.getEvidence({ eventId: order.eventId }) : [],
    ]);
    const sourceEvidence = order.sourceReport?.photos || eventEvidence;
    root.innerHTML = `
      <section class="card">
        <div class="card-head">
          <div>
            <div class="card-title">${escapeHtml(order.title)}</div>
            <div class="card-extra">${escapeHtml(order.id)} · ${escapeHtml(order.department)} · ${escapeHtml(order.owner)}</div>
          </div>
          <div class="event-side-top">${priorityBadge(order.priority)}${statusPill(order.status, "orange")}</div>
        </div>
        <div class="card-body">
          ${handoffMarkup(workOrderHandoff(order))}
          <div class="detail-list">
            <div class="detail-row detail-row-deadline"><span>处置期限</span><b>${slaText(order.deadline, order.deadlineTone, order.deadlineAt)}</b></div>
            <div class="detail-row"><span>整改说明</span><b>${escapeHtml(order.note || "尚未提交")}</b></div>
            <div class="detail-row"><span>提交时间</span><b>${escapeHtml(order.submittedAt ? new Date(order.submittedAt).toLocaleString("zh-CN", { hour12: false }) : "—")}</b></div>
          </div>
        </div>
      </section>
      <div class="verification-compare">
        <section class="card">
          <div class="card-head"><div class="card-title">原始问题证据</div><span class="card-extra">${order.sourceReport ? "群众上报图片" : "事件图片"}</span></div>
          <div class="card-body">${verificationMedia(sourceEvidence, "未找到原始问题图片")}</div>
        </section>
        <section class="card">
          <div class="card-head"><div class="card-title">部门整改后证据</div><span class="card-extra">${rectificationEvidence.length} 个文件</span></div>
          <div class="card-body">${verificationMedia(rectificationEvidence, "责任部门尚未提交整改图片")}</div>
        </section>
      </div>
      <section class="card verification-decision-card">
        <div class="card-body verification-decision-bar">
          <div>
            <strong>受理部门复检结果判断</strong>
            <span>先核对整改部门上传视频，再核对飞手复检影像，并作三路判断。受理部门判为合格后只转交派遣部门结项。</span>
          </div>
          <div class="verification-actions">
            <button class="verification-action-btn" data-action="return-evidence" data-work-order-id="${escapeHtml(order.id)}">不合格 · 退回整改</button>
            <button class="verification-action-btn" data-action="request-uav-recheck" data-work-order-id="${escapeHtml(order.id)}">存疑 · 再退飞手复检</button>
            <button class="verification-action-btn primary" data-action="submit-management-verification" data-work-order-id="${escapeHtml(order.id)}">合格 · 转派遣结项</button>
          </div>
        </div>
      </section>
    `;
  } catch (error) {
    root.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
    notify?.(error.message, "error");
  }
}

const pages = {
  "ops-dashboard": opsDashboard,
  "intake-pilot-reports": intakePilotReports,
  "intake-recheck-review": intakeRecheckReview,
  "intake-forwarded": intakeForwarded,
  "dispatch-queue": dispatchQueue,
  "dispatch-periodic": dispatchPeriodic,
  "dispatch-closure": dispatchClosure,
  "ops-roi": opsRoi,
  "ops-tasks": opsTasks,
  "ops-events": opsEvents,
  "ops-review": opsReview,
  "ops-workorders": opsWorkorders,
  "ops-verification": opsVerification,
};

export function renderOperationsPage(pageId, { role = "intake" } = {}) {
  const page = pages[pageId] || opsDashboard;
  return page(role);
}

export function mountOperationsPage(pageId, { notify } = {}) {
  if (pageId === "dispatch-queue") {
    const root = document.querySelector("#dispatch-citizen-list");
    if (!root) return;
    const departments = DEPARTMENT_OPTIONS.filter((name) =>
      ["城管部门", "市政设施部门", "排水防涝部门", "交通设施部门", "市容环卫部门"].includes(name),
    );
    const load = async () => {
      try {
        const data = await api.getCitizenReports();
        const reports = (data.reports || []).filter(
          (report) => report.status === "processing" && !report.assignedDepartment,
        );
        if (!reports.length) {
          root.innerHTML = '<div class="empty-state">当前没有待派遣的群众可信报告。</div>';
          return;
        }
        root.innerHTML = `
          <div class="role-entry-list">
            ${reports.map((report) => `
              <div class="role-entry-row green" data-report-id="${escapeHtml(report.id)}">
                <span class="role-entry-index"></span>
                <span class="role-entry-copy">
                  <strong>${escapeHtml(report.category)}</strong>
                  <small>${escapeHtml(report.id)} · ${escapeHtml(report.location)} · ${escapeHtml(report.description)}</small>
                </span>
                <em>受理已判定可信</em>
                <select class="filter-select" data-dispatch-department>
                  <option value="">选择整改部门</option>
                  ${departments.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("")}
                </select>
                <button type="button" class="primary-btn" data-dispatch-citizen>派发</button>
              </div>
            `).join("")}
          </div>
        `;
        root.querySelectorAll("[data-dispatch-citizen]").forEach((button) => {
          button.addEventListener("click", async () => {
            const row = button.closest("[data-report-id]");
            const department = row.querySelector("[data-dispatch-department]").value;
            if (!department) {
              notify?.("请先选择整改部门", "error");
              return;
            }
            button.disabled = true;
            try {
              const report = reports.find((item) => item.id === row.dataset.reportId);
              await api.dispatchCitizenReport(report.id, {
                department,
                priority: "S2",
                title: `${report.category}整改`,
              });
              notify?.(`已将群众可信报告派发给${department}`, "success");
              await load();
            } catch (error) {
              notify?.(error.message, "error");
              button.disabled = false;
            }
          });
        });
      } catch (error) {
        root.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
      }
    };
    void load();
    return;
  }
  if (pageId === "ops-workorders") {
    const kanban = document.querySelector("#workorder-kanban");
    const keyword = document.querySelector("[data-workorder-keyword]");
    const department = document.querySelector("[data-workorder-department]");
    const priority = document.querySelector("[data-workorder-priority]");
    const count = document.querySelector("[data-workorder-result-count]");
    if (!kanban || !keyword || !department || !priority || !count) return;
    let timer = null;
    const paint = () => {
      workOrderFilterState.keyword = keyword.value.trim();
      workOrderFilterState.department = department.value;
      workOrderFilterState.priority = priority.value;
      kanban.innerHTML = workOrderKanbanMarkup();
      count.textContent = `共 ${filteredWorkOrders().length} 项工单`;
    };
    keyword.value = workOrderFilterState.keyword;
    department.value = workOrderFilterState.department;
    priority.value = workOrderFilterState.priority;
    keyword.addEventListener("input", () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(paint, 250);
    });
    keyword.addEventListener("keydown", (event) => {
      if (event.key === "Enter") paint();
    });
    document.querySelector('[data-action="search-workorders"]')?.addEventListener("click", paint);
    document.querySelector('[data-action="reset-workorders"]')?.addEventListener("click", () => {
      keyword.value = "";
      department.value = "";
      priority.value = "";
      paint();
    });
    return;
  }
  if (pageId === "ops-tasks") {
    const rows = document.querySelector("[data-task-rows]");
    const keyword = document.querySelector("[data-task-keyword]");
    const priority = document.querySelector("[data-task-priority]");
    const status = document.querySelector("[data-task-status]");
    const count = document.querySelector("[data-task-result-count]");
    if (!rows || !keyword || !priority || !status || !count) return;
    let timer = null;
    const paint = () => {
      taskFilterState.keyword = keyword.value.trim();
      taskFilterState.priority = priority.value;
      taskFilterState.status = status.value;
      rows.innerHTML = filteredTaskRows();
      count.textContent = `共 ${filteredTasks().length} 项任务`;
    };
    keyword.value = taskFilterState.keyword;
    priority.value = taskFilterState.priority;
    status.value = taskFilterState.status;
    keyword.addEventListener("input", () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(paint, 250);
    });
    keyword.addEventListener("keydown", (event) => {
      if (event.key === "Enter") paint();
    });
    document.querySelector('[data-action="search-tasks"]')?.addEventListener("click", paint);
    document.querySelector('[data-action="reset-tasks"]')?.addEventListener("click", () => {
      keyword.value = "";
      priority.value = "";
      status.value = "";
      paint();
    });
    return;
  }
  if (pageId === "ops-review") {
    const list = document.querySelector("#review-event-list");
    const keyword = document.querySelector("[data-review-keyword]");
    const priority = document.querySelector("[data-review-priority]");
    const status = document.querySelector("[data-review-status]");
    if (!list || !keyword || !priority || !status) return;
    let timer = null;
    const paint = () => {
      list.innerHTML = reviewEventListMarkup();
    };
    keyword.value = reviewState.keyword;
    priority.value = reviewState.priority;
    status.value = reviewState.status;
    const search = () => {
      reviewState.keyword = keyword.value.trim();
      reviewState.priority = priority.value;
      reviewState.status = status.value;
      reviewState.page = 1;
      paint();
    };
    keyword.addEventListener("input", () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(search, 250);
    });
    keyword.addEventListener("keydown", (event) => {
      if (event.key === "Enter") search();
    });
    document.querySelector('[data-action="search-review-events"]')?.addEventListener("click", search);
    document.querySelector('[data-action="reset-review-events"]')?.addEventListener("click", () => {
      keyword.value = "";
      priority.value = "";
      status.value = "";
      search();
    });
    list.addEventListener("click", (event) => {
      const previous = event.target.closest('[data-action="review-prev-page"]');
      const next = event.target.closest('[data-action="review-next-page"]');
      if (previous) {
        reviewState.page = Math.max(1, reviewState.page - 1);
        paint();
      } else if (next) {
        reviewState.page += 1;
        paint();
      }
    });
    return;
  }
  if (!["ops-verification", "intake-recheck-review"].includes(pageId)) return;
  const select = document.querySelector("[data-verification-select]");
  const detail = document.querySelector("#verification-detail");
  if (!select || !detail) return;
  const load = () => renderVerificationDetail(detail, select.value, notify);
  select.addEventListener("change", load);
  void load();
}
