/* 心妍的工作台 · 科研资料库（离线精选，链接均已核验） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.ZWB_RESEARCH = factory(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  return {
    version: 1,
    updatedAt: '2026-12-14',
    intro: '心妍，这份资料库按四条线铺开：EEG 解码、神经建模、医学影像 AI、科研工程底座。每天挑 1-2 条，先跑通代码再读论文；8 周后你会有一个能在组会讲清楚、也能写进简历的小项目。',
    tracks: [
      {
        id: 'bci-eeg',
        title: '脑机接口与 EEG 解码',
        emoji: '🧠',
        summary: '从 MNE 读数据到复现 EEGNet，8 周做出可讲的小项目',
        level: '入门',
        keywords: ['EEG', 'BCI', 'decoding', 'MNE', 'motor imagery'],
        roadmap: [
          {
            week: 1,
            title: 'EEG 数据与 MNE 工具链',
            goal: '能独立读入一份公开 EEG，做基本质控并画出第一张图',
            tasks: ['装好 MNE-Python 与 Jupyter，跑通官方入门教程', '读入 PhysioNet 运动想象数据，画波形、功率谱与电极位置', '记录采样率、通道数、事件码与坏道，写成数据卡片'],
            deliverable: '一页数据探查笔记（3 张图 + 参数表）',
            resources: [{ label: 'MNE 官方教程目录', url: 'https://mne.tools/stable/auto_tutorials/index.html' }, { label: 'PhysioNet 运动想象数据', url: 'https://physionet.org/content/eegmmidb/1.0.0/' }]
          },
          {
            week: 2,
            title: '事件相关电位与时频分析',
            goal: '理解 ERP 与 ERD/ERS，会做 epoch 与时频分解',
            tasks: ['按事件码切 epoch，做基线校正与叠加平均', '用 Morlet 小波画 8-30 Hz 时频图，标出 ERD 潜伏期', '对比左右手想象时 C3 与 C4 的能量差异'],
            deliverable: 'ERD/ERS 时频对比图 + 200 字解释',
            resources: [{ label: 'BCI IV 2a 数据说明', url: 'https://moabb.neurotechx.com/docs/generated/moabb.datasets.BNCI2014_001.html' }, { label: 'MNE 官方教程目录', url: 'https://mne.tools/stable/auto_tutorials/index.html' }]
          },
          {
            week: 3,
            title: '经典解码基线：CSP + LDA',
            goal: '跑出可复现的运动想象分类基线，理解数据泄漏',
            tasks: ['用 MOABB 跑 BNCI2014_001 的 LogVariance+LDA 与 CSP+LDA', '按 session 做交叉验证，确认训练集与测试集不交叉', '记录 9 个被试的准确率与混淆矩阵'],
            deliverable: '基线准确率表格（9 被试 × 2 划分）',
            resources: [{ label: 'CSP 原始论文', url: 'https://doi.org/10.1109/MSP.2008.4408441' }, { label: 'MOABB 文档', url: 'https://moabb.neurotechx.com/docs/index.html' }]
          },
          {
            week: 4,
            title: '深度学习第一课：EEGNet',
            goal: '用 Braindecode 复现 EEGNet，与 CSP 基线公平对比',
            tasks: ['读 EEGNet 论文的 depthwise 与 separable 卷积设计', '在 Braindecode 中训练 EEGNet，统一预处理与数据划分', '打印参数量与单 epoch 时间，画训练曲线'],
            deliverable: 'EEGNet vs CSP 对比表 + 训练曲线',
            resources: [{ label: 'EEGNet 论文', url: 'https://arxiv.org/abs/1611.08024' }, { label: 'Braindecode 文档', url: 'https://braindecode.org/stable/index.html' }]
          },
          {
            week: 5,
            title: '跨被试泛化与评估协议',
            goal: '理解跨被试难点，会选正确的评估协议',
            tasks: ['用 MOABB 的 CrossSubjectEvaluation 跑 3 个数据集', '对比被试内、跨 session、跨被试三种划分', '读一篇 EEG 迁移学习综述，列出 3 个可用方法'],
            deliverable: '三种划分的结果对比 + 迁移方法清单',
            resources: [{ label: 'MOABB 文档', url: 'https://moabb.neurotechx.com/docs/index.html' }, { label: 'EEG 深度学习综述', url: 'https://doi.org/10.1088/1741-2552/ab260c' }]
          },
          {
            week: 6,
            title: '可解释性：卷积核看到了什么',
            goal: '能把模型学到的特征对应回时频与电极位置',
            tasks: ['可视化 EEGNet 第一层卷积核与输入梯度', '找 2 个高置信度错例，回看原始波形', '对照 Schirrmeister 论文的特征可视化方法'],
            deliverable: '一张可解释性图 + 错例分析段落',
            resources: [{ label: 'Schirrmeister 论文', url: 'https://doi.org/10.1002/hbm.23730' }, { label: 'Braindecode 文档', url: 'https://braindecode.org/stable/index.html' }]
          },
          {
            week: 7,
            title: '从分类到脑网络：功能连接入门',
            goal: '会算 PLV 与相干，构建功能连接矩阵',
            tasks: ['用滤波后的数据算 22 通道 PLV 与相干矩阵', '画连接矩阵与电极拓扑图，比较左右手条件', '读脑网络综述，理解图指标在研究里怎么用'],
            deliverable: '条件对比的连接矩阵 + 图指标表',
            resources: [{ label: '脑网络综述', url: 'https://doi.org/10.1038/nn.4502' }, { label: 'MNE-Python 文档', url: 'https://mne.tools/stable/index.html' }]
          },
          {
            week: 8,
            title: '小项目：端到端解码 pipeline',
            goal: '把前 7 周串成可复现项目并讲清楚',
            tasks: ['写一个从原始数据到报告的固定脚本，固定随机种子', '在 GitHub 建仓，写 README 与运行说明', '做 10 分钟组会汇报，留 3 页备用幻灯片'],
            deliverable: 'GitHub 仓库 + 4 页报告 + 组会 10 分钟',
            resources: [{ label: 'MOABB 项目主页', url: 'https://moabb.neurotechx.com/docs/index.html' }, { label: 'Braindecode 文档', url: 'https://braindecode.org/stable/index.html' }]
          }
        ],
        papers: [
          {
            id: 'eegnet2018',
            title: 'EEGNet: A Compact Convolutional Network for EEG-based Brain-Computer Interfaces',
            authors: 'Lawhern et al.', year: 2018, venue: 'Journal of Neural Engineering',
            url: 'https://arxiv.org/abs/1611.08024',
            why: '最小可复现的 EEG 深度模型，第 4 周直接照它搭', level: '入门', kind: '经典', tags: ['EEG', 'CNN', 'BCI'],
            code: 'https://github.com/vlawhern/arl-eegmodels'
          },
          {
            id: 'schirrmeister2017',
            title: 'Deep learning with convolutional neural networks for EEG decoding and visualization',
            authors: 'Schirrmeister et al.', year: 2017, venue: 'Human Brain Mapping',
            url: 'https://doi.org/10.1002/hbm.23730',
            why: '讲清卷积核如何对应时频特征，配代码做可视化', level: '入门', kind: '经典', tags: ['EEG', 'CNN', 'visualization'],
            code: 'https://github.com/braindecode/braindecode'
          },
          {
            id: 'csp2008',
            title: 'Optimizing spatial filters for robust EEG single-trial analysis',
            authors: 'Blankertz et al.', year: 2008, venue: 'IEEE Signal Processing Magazine',
            url: 'https://doi.org/10.1109/MSP.2008.4408441',
            why: 'CSP 是运动想象基线，先懂它才知深度学习赢在哪', level: '入门', kind: '经典', tags: ['CSP', 'motor imagery'],
            code: ''
          },
          {
            id: 'tangermann2012',
            title: 'Review of the BCI Competition IV',
            authors: 'Tangermann et al.', year: 2012, venue: 'Frontiers in Neuroscience',
            url: 'https://doi.org/10.3389/fnins.2012.00055',
            why: '2a 数据集的官方说明，避免用错标签与划分', level: '入门', kind: '经典', tags: ['BCI', 'dataset'],
            code: ''
          },
          {
            id: 'lotte2018',
            title: 'A review of classification algorithms for EEG-based brain-computer interfaces: a 10 year update',
            authors: 'Lotte et al.', year: 2018, venue: 'Journal of Neural Engineering',
            url: 'https://doi.org/10.1088/1741-2552/aab2f2',
            why: '一次补齐经典算法脉络，选题时知道哪些已做透', level: '入门', kind: '综述', tags: ['review', 'classification'],
            code: ''
          },
          {
            id: 'roy2019',
            title: 'Deep learning-based electroencephalography analysis: a systematic review',
            authors: 'Roy et al.', year: 2019, venue: 'Journal of Neural Engineering',
            url: 'https://doi.org/10.1088/1741-2552/ab260c',
            why: '深度学习在 EEG 的全面盘点，找 gap 从这里开始', level: '进阶', kind: '综述', tags: ['deep learning', 'review'],
            code: ''
          },
          {
            id: 'moabb2018',
            title: 'MOABB: trustworthy algorithm benchmarking for BCIs',
            authors: 'Jayaram & Barachant', year: 2018, venue: 'Journal of Neural Engineering',
            url: 'https://doi.org/10.1088/1741-2552/aadea0',
            why: '把谁更强变成可复现实验，第 5 周跨被试必用', level: '入门', kind: '经典', tags: ['benchmark', 'BCI'],
            code: 'https://github.com/NeuroTechX/moabb'
          },
          {
            id: 'labram2024',
            title: 'Large Brain Model for Learning Generic Representations with Tremendous EEG Data in BCI',
            authors: 'Jiang et al.', year: 2024, venue: 'ICLR 2024',
            url: 'https://arxiv.org/abs/2405.18765',
            why: 'EEG 基础模型代表作，正好接课题组大模型方向', level: '进阶', kind: '前沿', tags: ['EEG', 'foundation model', 'self-supervised'],
            code: 'https://github.com/935963004/LaBraM'
          }
        ],
        datasets: [
          { name: 'PhysioNet EEG Motor Movement/Imagery', url: 'https://physionet.org/content/eegmmidb/1.0.0/', why: '109 人、任务简单，最适合第 1-2 周练手', scale: '109 被试 · 64 通道 · 约 160 小时', level: '入门' },
          { name: 'BCI Competition IV 2a（MOABB 版）', url: 'https://moabb.neurotechx.com/docs/generated/moabb.datasets.BNCI2014_001.html', why: '四类运动想象标准基准，第 3-5 周的主数据集', scale: '9 被试 · 22 通道 · 5184 trial', level: '入门' },
          { name: 'OpenNeuro', url: 'https://openneuro.org/', why: '按 BIDS 找 EEG 与 MEG，扩实验不必求人要数据', scale: '1000+ 公开数据集 · BIDS 格式', level: '进阶' }
        ],
        tools: [
          { name: 'MNE-Python', url: 'https://mne.tools/stable/index.html', why: 'EEG 预处理事实标准，官方教程就是学习路径', install: 'pip install mne' },
          { name: 'MOABB', url: 'https://moabb.neurotechx.com/docs/index.html', why: '158 个公开数据集加统一评测，省掉造轮子', install: 'pip install moabb' },
          { name: 'Braindecode', url: 'https://braindecode.org/stable/index.html', why: 'PyTorch 原生 EEG 模型库，EEGNet 一行调用', install: 'pip install braindecode' }
        ],
        courses: [
          { title: 'MNE-Python 官方教程', platform: 'MNE 官方文档', url: 'https://mne.tools/stable/auto_tutorials/index.html', why: '从读数据到源定位全流程，边看边跑最有效', hours: '约 10 小时', level: '入门' },
          { title: 'Neuromatch Academy: Computational Neuroscience', platform: 'Neuromatch Academy', url: 'https://compneuro.neuromatch.io/', why: '补神经科学底子，代码可跑，英文可开字幕', hours: '约 30 小时', level: '入门' },
          { title: 'B 站 EEG 与脑机接口入门视频', platform: 'Bilibili', url: 'https://search.bilibili.com/all?keyword=EEG%E8%84%91%E6%9C%BA%E6%8E%A5%E5%8F%A3%E5%85%A5%E9%97%A8', why: '中文概念补充，10 分钟一节适合碎片时间', hours: '按需检索', level: '入门' }
        ]
      },
      {
        id: 'comp-neuro',
        title: '计算神经科学与神经建模',
        emoji: '⚡',
        summary: '用 Brian2 与 TVB 把神经元和脑网络跑起来，接 EEG 与神经调控',
        level: '进阶',
        keywords: ['computational neuroscience', 'spiking neuron', 'brain network', 'TVB', 'neuromodulation'],
        roadmap: [
          {
            week: 1,
            title: '从 Hodgkin-Huxley 开始',
            goal: '用代码复现动作电位，理解每个电流项',
            tasks: ['用 Brian2 实现 HH 方程，模拟 10 ms 电流注射', '扫描钠钾电导，画出不同放电形态', '和教材里的膜电位曲线逐项对照'],
            deliverable: 'HH 参数扫描图 + 一页公式推导',
            resources: [{ label: 'Neuronal Dynamics 在线教材', url: 'https://neuronaldynamics.epfl.ch/' }, { label: 'Brian2 文档', url: 'https://brian2.readthedocs.io/' }]
          },
          {
            week: 2,
            title: 'LIF 模型与 f-I 曲线',
            goal: '掌握简化神经元模型，理解发放率编码',
            tasks: ['实现 LIF 与指数 LIF，测 f-I 曲线', '加噪声电流，观察首次发放时间抖动', '对比 HH 与 LIF 的计算代价与拟合误差'],
            deliverable: '三种神经元模型的 f-I 对比图',
            resources: [{ label: 'Neuronal Dynamics 在线教材', url: 'https://neuronaldynamics.epfl.ch/' }, { label: 'NEST 模拟器文档', url: 'https://www.nest-simulator.org/' }]
          },
          {
            week: 3,
            title: '突触、可塑性与 E/I 网络',
            goal: '会搭一个能自发放电的兴奋抑制网络',
            tasks: ['实现 STDP 规则，观察权重分布变化', '搭 1000 个神经元的随机 E/I 网络', '统计群体发放率与同步指数'],
            deliverable: '网络 raster 图 + 发放率统计',
            resources: [{ label: 'NEST 模拟器文档', url: 'https://www.nest-simulator.org/' }, { label: 'Brian2 文档', url: 'https://brian2.readthedocs.io/' }]
          },
          {
            week: 4,
            title: '动力学视角：相平面与分岔',
            goal: '用动力系统语言解释神经元的开关行为',
            tasks: ['画 LIF 与 Izhikevich 模型的相平面', '以输入电流为参数画分岔图', '读 Izhikevich 论文，复现 4 种放电模式'],
            deliverable: '分岔图 + 模式复现图',
            resources: [{ label: 'Izhikevich 论文', url: 'https://doi.org/10.1109/TNN.2003.820440' }, { label: 'Neuronal Dynamics 在线教材', url: 'https://neuronaldynamics.epfl.ch/' }]
          },
          {
            week: 5,
            title: '神经质量模型与 EEG 正演',
            goal: '用 Jansen-Rit 模型生成节律并解释 EEG 频谱',
            tasks: ['实现 Jansen-Rit 三群体模型', '调输入噪声，生成 alpha 与 beta 节律', '把模拟 PSD 与真实 EEG 频谱放同一张图'],
            deliverable: '模拟与真实 PSD 对比图 + 机制说明',
            resources: [{ label: 'Jansen-Rit 论文', url: 'https://doi.org/10.1007/BF00199471' }, { label: 'The Virtual Brain 官网', url: 'https://www.thevirtualbrain.org/' }]
          },
          {
            week: 6,
            title: '脑网络：结构、功能与图指标',
            goal: '会从连接矩阵算图指标并解释其含义',
            tasks: ['下载 HCP 一份结构连接矩阵，算模块度与效率', '用 PLV 构建功能连接，比较个体差异', '读 Network Neuroscience 综述，整理指标清单'],
            deliverable: '连接矩阵 + 图指标表 + 文献清单',
            resources: [{ label: '脑网络综述', url: 'https://doi.org/10.1038/nn.4502' }, { label: 'Human Connectome Project', url: 'https://www.humanconnectome.org/' }]
          },
          {
            week: 7,
            title: '神经调控建模：TMS 与 tDCS 电场',
            goal: '会算刺激电场，理解剂量与个体差异',
            tasks: ['用 SimNIBS 跑一个头模的 TMS 电场仿真', '比较不同线圈位置在靶区的电场强度', '查文献看电场强度与行为效应的关系'],
            deliverable: '电场分布图 + 刺激参数对照表',
            resources: [{ label: 'SimNIBS 官方文档', url: 'https://simnibs.github.io/simnibs/build/html/index.html' }, { label: '大尺度脑动力学综述', url: 'https://doi.org/10.1038/nn.4497' }]
          },
          {
            week: 8,
            title: '小项目：网络模型 + 刺激仿真',
            goal: '用 TVB 或 Brian2 做一个可解释的仿真实验',
            tasks: ['在 TVB 中搭一个被试化脑网络模型', '加一个虚拟刺激，比较刺激前后网络动力学', '写 4 页报告并做 10 分钟组会汇报'],
            deliverable: '仿真代码 + 4 页报告 + 组会幻灯片',
            resources: [{ label: 'The Virtual Brain 论文', url: 'https://doi.org/10.3389/fninf.2013.00010' }, { label: 'The Virtual Brain 官网', url: 'https://www.thevirtualbrain.org/' }]
          }
        ],
        papers: [
          {
            id: 'hodgkin1952',
            title: 'A quantitative description of membrane current and its application to conduction and excitation in nerve',
            authors: 'Hodgkin & Huxley', year: 1952, venue: 'The Journal of Physiology',
            url: 'https://doi.org/10.1113/jphysiol.1952.sp004764',
            why: '所有神经模型的起点，读原文才懂假设从哪来', level: '进阶', kind: '经典', tags: ['HH model', 'electrophysiology'],
            code: ''
          },
          {
            id: 'izhikevich2003',
            title: 'Simple model of spiking neurons',
            authors: 'Izhikevich', year: 2003, venue: 'IEEE Transactions on Neural Networks',
            url: 'https://doi.org/10.1109/TNN.2003.820440',
            why: '一个公式复现 20 种放电模式，最快建立分岔直觉', level: '入门', kind: '经典', tags: ['spiking neuron', 'dynamics'],
            code: ''
          },
          {
            id: 'jansen1995',
            title: 'Electroencephalogram and visual evoked potential generation in a mathematical model of coupled cortical columns',
            authors: 'Jansen & Rit', year: 1995, venue: 'Biological Cybernetics',
            url: 'https://doi.org/10.1007/BF00199471',
            why: 'EEG 神经质量模型源头，第 5 周照它实现', level: '进阶', kind: '经典', tags: ['neural mass model', 'EEG'],
            code: ''
          },
          {
            id: 'bassett2017',
            title: 'Network neuroscience',
            authors: 'Bassett & Sporns', year: 2017, venue: 'Nature Neuroscience',
            url: 'https://doi.org/10.1038/nn.4502',
            why: '脑网络分析框架综述，第 6 周图指标都在这', level: '入门', kind: '综述', tags: ['brain network', 'graph theory'],
            code: ''
          },
          {
            id: 'breakspear2017',
            title: 'Dynamic models of large-scale brain activity',
            authors: 'Breakspear', year: 2017, venue: 'Nature Neuroscience',
            url: 'https://doi.org/10.1038/nn.4497',
            why: '大尺度脑动力学建模综述，看懂 TVB 在做什么', level: '进阶', kind: '综述', tags: ['whole-brain model', 'dynamics'],
            code: ''
          },
          {
            id: 'tvb2013',
            title: 'The Virtual Brain: a simulator of primate brain network dynamics',
            authors: 'Sanz Leon et al.', year: 2013, venue: 'Frontiers in Neuroinformatics',
            url: 'https://doi.org/10.3389/fninf.2013.00010',
            why: '全脑网络仿真平台论文，第 8 周项目可直接复用', level: '进阶', kind: '经典', tags: ['whole-brain', 'simulation'],
            code: ''
          },
          {
            id: 'neftci2019',
            title: 'Surrogate Gradient Learning in Spiking Neural Networks',
            authors: 'Neftci et al.', year: 2019, venue: 'IEEE Signal Processing Magazine',
            url: 'https://doi.org/10.1109/MSP.2019.2931595',
            why: '脉冲网络怎么训练，SNN 与 EEG 交叉的前沿', level: '进阶', kind: '前沿', tags: ['SNN', 'surrogate gradient'],
            code: ''
          }
        ],
        datasets: [
          { name: 'NeuroMorpho.Org', url: 'https://neuromorpho.org/', why: '30 万神经元形态数据，建模要真实几何时用它', scale: '30 万+ 重建 · 1500+ 细胞类型', level: '进阶' },
          { name: 'Human Connectome Project', url: 'https://www.humanconnectome.org/', why: '结构加功能连接组，做脑网络与 TVB 的标配', scale: '1200 被试 · 多模态 MRI', level: '进阶' },
          { name: 'CRCNS 数据共享平台', url: 'https://crcns.org/', why: '电生理与行为公开数据，找真实 spike 训练自己', scale: '多实验室共享 · 胞外记录为主', level: '进阶' }
        ],
        tools: [
          { name: 'Brian2', url: 'https://brian2.readthedocs.io/', why: '公式即代码，写 HH 与 LIF 最快上手', install: 'pip install brian2' },
          { name: 'NEST Simulator', url: 'https://www.nest-simulator.org/', why: '大网络脉冲仿真，E/I 平衡网络首选', install: 'conda install -c conda-forge nest-simulator' },
          { name: 'The Virtual Brain', url: 'https://www.thevirtualbrain.org/', why: '全脑网络模型图形界面，第 8 周直接仿真', install: 'pip install tvb-library' }
        ],
        courses: [
          { title: 'Neuronal Dynamics（在线教材 + Python 练习）', platform: 'EPFL', url: 'https://neuronaldynamics.epfl.ch/', why: '习题全配代码，最系统的神经建模路径', hours: '约 40 小时', level: '入门' },
          { title: 'Computational Neuroscience', platform: 'Coursera', url: 'https://www.coursera.org/learn/computational-neuroscience', why: '经典慕课，把 HH 到网络串一遍', hours: '约 20 小时', level: '入门' },
          { title: 'SimNIBS 仿真教程', platform: 'SimNIBS 官方文档', url: 'https://simnibs.github.io/simnibs/build/html/index.html', why: '第 7 周神经调控电场，照教程跑头模', hours: '约 5 小时', level: '进阶' }
        ]
      },
      {
        id: 'med-ai',
        title: '医学影像与临床 AI',
        emoji: '🩻',
        summary: '从 DICOM 读片到 nnU-Net 分割，做能讲清楚的影像实验',
        level: '进阶',
        keywords: ['medical imaging', 'MONAI', 'segmentation', 'DICOM', 'clinical AI'],
        roadmap: [
          {
            week: 1,
            title: '医学影像格式与读片',
            goal: '看得懂 DICOM 与 NIfTI，会做窗宽窗位与配准前检查',
            tasks: ['用 SimpleITK 读一份 NIfTI，打印方向与体素间距', '在 3D Slicer 里看 MRI 与 CT，练窗宽窗位', '把一张 CT 转成不同窗位截图，说明用途'],
            deliverable: '一份影像解剖卡（方向、间距、窗位图）',
            resources: [{ label: '3D Slicer 官方文档', url: 'https://slicer.readthedocs.io/en/latest/' }, { label: 'SimpleITK 官网', url: 'https://simpleitk.org/' }]
          },
          {
            week: 2,
            title: '分割基础：U-Net 与 Dice',
            goal: '手写 U-Net 并理解分割指标',
            tasks: ['读 U-Net 论文，手写编码器解码器与跳跃连接', '实现 Dice 损失并对比交叉熵', '报告 Dice、IoU 与 Hausdorff 距离'],
            deliverable: 'U-Net 训练脚本 + 指标曲线',
            resources: [{ label: 'U-Net 论文', url: 'https://arxiv.org/abs/1505.04597' }, { label: 'MONAI 代码仓库', url: 'https://github.com/Project-MONAI/MONAI' }]
          },
          {
            week: 3,
            title: 'MONAI 实战：2D 分类基线',
            goal: '用 MONAI 数据管道跑通一个公开影像分类任务',
            tasks: ['下载 MedMNIST 中 2 个数据集，统一预处理', '搭 ResNet 基线，记录 AUC 与准确率', '做训练集重采样，观察类别不均衡影响'],
            deliverable: '2D 分类结果表 + 混淆矩阵',
            resources: [{ label: 'MedMNIST 官网', url: 'https://medmnist.com/' }, { label: 'MONAI 官方教程', url: 'https://github.com/Project-MONAI/tutorials' }]
          },
          {
            week: 4,
            title: '3D 分割与 nnU-Net',
            goal: '跑通自动配置的 3D 分割，理解它赢在哪',
            tasks: ['在小数据集上训练 nnU-Net，记录自动配置参数', '对比手工 U-Net 与 nnU-Net 的 Dice', '分析预处理与后处理各贡献多少'],
            deliverable: 'nnU-Net 实验记录 + 对比结论',
            resources: [{ label: 'nnU-Net 代码仓库', url: 'https://github.com/MIC-DKFZ/nnUNet' }, { label: 'MONAI 官方教程', url: 'https://github.com/Project-MONAI/tutorials' }]
          },
          {
            week: 5,
            title: '临床分类与评估指标',
            goal: '会按临床习惯报告敏感度、特异度与校准',
            tasks: ['在胸片数据上训练分类器，画 ROC 与 PR 曲线', '算敏感度、特异度与校准曲线', '按年龄或设备分层，看性能是否一致'],
            deliverable: '分类评估报告（含分层分析）',
            resources: [{ label: 'CheXNet 论文', url: 'https://arxiv.org/abs/1711.05225' }, { label: 'MIMIC-CXR 数据', url: 'https://physionet.org/content/mimic-cxr/2.0.0/' }]
          },
          {
            week: 6,
            title: '可解释性与失败分析',
            goal: '能定位模型错在哪，并用证据说话',
            tasks: ['用 Grad-CAM 看模型关注区域是否在病灶', '收集 10 个失败案例，按类型归类', '请师兄或医生看 3 个案例，记录反馈'],
            deliverable: '失败案例图集 + 归因表',
            resources: [{ label: '医学影像深度学习综述', url: 'https://doi.org/10.1016/j.media.2017.07.005' }, { label: '3D Slicer 分割教程', url: 'https://slicer.readthedocs.io/en/latest/user_guide/image_segmentation.html' }]
          },
          {
            week: 7,
            title: '基础模型与多模态',
            goal: '会微调医学分割基础模型，理解其边界',
            tasks: ['用 MedSAM 在 10 张图上做提示分割', '微调解码器，对比零样本与微调结果', '读医疗基础模型综述，列 3 个待解问题'],
            deliverable: 'MedSAM 微调 demo + 问题清单',
            resources: [{ label: 'MedSAM 论文', url: 'https://doi.org/10.1038/s41467-024-44824-z' }, { label: '医疗基础模型综述', url: 'https://doi.org/10.1038/s41586-023-05881-4' }]
          },
          {
            week: 8,
            title: '小项目：可复现影像实验',
            goal: '做一个有对照、有评估、能复现的影像实验',
            tasks: ['定一个具体问题，选公开数据与基线', '固定划分与随机种子，跑 3 组消融', '写 4 页报告，附数据卡与失败案例'],
            deliverable: '代码仓库 + 4 页报告 + 组会汇报',
            resources: [{ label: 'MONAI 官方教程', url: 'https://github.com/Project-MONAI/tutorials' }, { label: 'nnU-Net 代码仓库', url: 'https://github.com/MIC-DKFZ/nnUNet' }]
          }
        ],
        papers: [
          {
            id: 'unet2015',
            title: 'U-Net: Convolutional Networks for Biomedical Image Segmentation',
            authors: 'Ronneberger et al.', year: 2015, venue: 'MICCAI 2015',
            url: 'https://arxiv.org/abs/1505.04597',
            why: '分割的起点，第 2 周手写一遍才算入门', level: '入门', kind: '经典', tags: ['segmentation', 'U-Net'],
            code: 'https://github.com/milesial/Pytorch-UNet'
          },
          {
            id: 'nnunet2021',
            title: 'nnU-Net: a self-configuring method for deep learning-based biomedical image segmentation',
            authors: 'Isensee et al.', year: 2021, venue: 'Nature Methods',
            url: 'https://doi.org/10.1038/s41592-020-01008-z',
            why: '自动配置常碾压手工调参，第 4 周直接跑基线', level: '进阶', kind: '经典', tags: ['segmentation', 'auto-config'],
            code: 'https://github.com/MIC-DKFZ/nnUNet'
          },
          {
            id: 'litjens2017',
            title: 'A survey on deep learning in medical image analysis',
            authors: 'Litjens et al.', year: 2017, venue: 'Medical Image Analysis',
            url: 'https://doi.org/10.1016/j.media.2017.07.005',
            why: '医学影像深度学习全景，先有地图再挑方向', level: '入门', kind: '综述', tags: ['survey', 'medical imaging'],
            code: ''
          },
          {
            id: 'medmnist2023',
            title: 'MedMNIST v2: A large-scale lightweight benchmark for 2D and 3D biomedical image classification',
            authors: 'Yang et al.', year: 2023, venue: 'Scientific Data',
            url: 'https://doi.org/10.1038/s41597-022-01721-8',
            why: '18 个轻量数据集加统一评测，作业级实验首选', level: '入门', kind: '经典', tags: ['benchmark', 'classification'],
            code: 'https://github.com/MedMNIST/MedMNIST'
          },
          {
            id: 'monai2022',
            title: 'MONAI: An open-source framework for deep learning in healthcare',
            authors: 'Cardoso et al.', year: 2022, venue: 'arXiv',
            url: 'https://arxiv.org/abs/2211.02701',
            why: '医疗影像工程化框架，第 3 周起都在用这套', level: '进阶', kind: '前沿', tags: ['framework', 'medical imaging'],
            code: 'https://github.com/Project-MONAI/MONAI'
          },
          {
            id: 'medsam2024',
            title: 'Segment anything in medical images',
            authors: 'Ma et al.', year: 2024, venue: 'Nature Communications',
            url: 'https://doi.org/10.1038/s41467-024-44824-z',
            why: '医学版 SAM，第 7 周微调就能出 demo', level: '进阶', kind: '前沿', tags: ['foundation model', 'segmentation'],
            code: 'https://github.com/bowang-lab/MedSAM'
          },
          {
            id: 'moor2023',
            title: 'Foundation models for generalist medical artificial intelligence',
            authors: 'Moor et al.', year: 2023, venue: 'Nature',
            url: 'https://doi.org/10.1038/s41586-023-05881-4',
            why: '医疗基础模型的路线图，写综述与开题都能用', level: '进阶', kind: '综述', tags: ['foundation model', 'clinical AI'],
            code: ''
          },
          {
            id: 'chexnet2017',
            title: 'CheXNet: Radiologist-Level Pneumonia Detection on Chest X-Rays with Deep Learning',
            authors: 'Rajpurkar et al.', year: 2017, venue: 'arXiv',
            url: 'https://arxiv.org/abs/1711.05225',
            why: '胸片分类经典案例，学 AUC 与临床指标怎么讲', level: '入门', kind: '经典', tags: ['chest X-ray', 'classification'],
            code: ''
          }
        ],
        datasets: [
          { name: 'MedMNIST+ / MedMNIST v2', url: 'https://medmnist.com/', why: '18 个数据集一键下载，不配环境就能开跑', scale: '70 万+ 2D 图 · 1 万 3D 图', level: '入门' },
          { name: 'MIMIC-CXR', url: 'https://physionet.org/content/mimic-cxr/2.0.0/', why: '带报告的胸片大数据，报告生成与多模态首选', scale: '37.7 万图 · 22.7 万检查', level: '进阶' },
          { name: 'OpenNeuro', url: 'https://openneuro.org/', why: '脑影像公开数据集中地，做脑分割与临床 MRI 可用', scale: '1000+ 数据集 · BIDS 格式', level: '进阶' }
        ],
        tools: [
          { name: 'MONAI', url: 'https://github.com/Project-MONAI/MONAI', why: '医疗影像的 PyTorch 全家桶，transforms 与模型现成', install: 'pip install monai' },
          { name: 'nnU-Net', url: 'https://github.com/MIC-DKFZ/nnUNet', why: '3D 分割开箱即用，跑通它就有了靠谱基线', install: 'pip install nnunetv2' },
          { name: 'SimpleITK', url: 'https://simpleitk.org/', why: 'DICOM 与 NIfTI 读写重采样，配 Slicer 查片', install: 'pip install SimpleITK' }
        ],
        courses: [
          { title: 'AI for Medicine', platform: 'Coursera / DeepLearning.AI', url: 'https://www.coursera.org/specializations/ai-for-medicine', why: '影像、诊断、预后三部分，医学 AI 的入门课', hours: '约 30 小时', level: '入门' },
          { title: 'MONAI 官方教程', platform: 'Project MONAI', url: 'https://github.com/Project-MONAI/tutorials', why: '从 2D 分类到 3D 分割的 notebook 全流程', hours: '约 12 小时', level: '进阶' },
          { title: '3D Slicer 影像分割教程', platform: '3D Slicer 官方文档', url: 'https://slicer.readthedocs.io/en/latest/user_guide/image_segmentation.html', why: '先会用 GUI 标数据，再谈模型为什么错', hours: '约 3 小时', level: '入门' }
        ]
      },
      {
        id: 'ml-foundation',
        title: '机器学习 / PyTorch 与科研工程基础',
        emoji: '🛠️',
        summary: '把 PyTorch、Git、实验管理练成肌肉记忆，让结果可复现',
        level: '入门',
        keywords: ['PyTorch', 'Git', 'reproducibility', 'experiment tracking', 'engineering'],
        roadmap: [
          {
            week: 1,
            title: 'Python 工程环境与 Git',
            goal: '有一个能复用一整年的项目模板仓库',
            tasks: ['用 uv 或 conda 建环境，锁住依赖版本', '建 GitHub 仓库，写 README、.gitignore 与目录结构', '练会分支、commit、PR 与回滚'],
            deliverable: '科研项目模板仓库（含依赖与环境说明）',
            resources: [{ label: 'PyTorch 官方教程', url: 'https://pytorch.org/tutorials/' }, { label: 'Hydra 官网', url: 'https://hydra.cc/' }]
          },
          {
            week: 2,
            title: 'PyTorch 训练循环',
            goal: '从零写出可读、可改的训练循环',
            tasks: ['实现 Dataset 与 DataLoader，加数据增广', '手写训练与验证循环，记录 loss 与准确率', '在 CIFAR-10 上把测试准确率练到 90% 以上'],
            deliverable: '训练脚本 + 学习曲线 + 指标报告',
            resources: [{ label: 'PyTorch 官方教程', url: 'https://pytorch.org/tutorials/' }, { label: 'CIFAR-10 数据集接口', url: 'https://docs.pytorch.org/vision/stable/generated/torchvision.datasets.CIFAR10.html' }]
          },
          {
            week: 3,
            title: '训练技巧与消融实验',
            goal: '知道每个训练技巧解决什么问题',
            tasks: ['做学习率调度、权重衰减与数据增广的消融', '对比 SGD 与 Adam，记录收敛差异', '把每组的超参与结果整理成表'],
            deliverable: '消融实验表 + 结论 5 条',
            resources: [{ label: '深度学习调参手册', url: 'https://github.com/google-research/tuning_playbook' }, { label: 'fast.ai 课程', url: 'https://course.fast.ai/' }]
          },
          {
            week: 4,
            title: '实验管理与可复现',
            goal: '任何一次实验都能被自己和别人复现',
            tasks: ['用 Hydra 管理配置，区分实验名与超参', '用 W&B 记录指标、代码版本与随机种子', '写一个脚本自动汇总多组结果成表'],
            deliverable: '可复现实验模板 + 自动汇总表',
            resources: [{ label: 'Weights & Biases', url: 'https://wandb.ai/' }, { label: 'Hydra 官网', url: 'https://hydra.cc/' }]
          },
          {
            week: 5,
            title: '论文复现方法论',
            goal: '能判断一篇论文的代码值不值得跟',
            tasks: ['读一篇 EEG 或影像论文的官方仓库结构', '跑通它的 baseline，记录环境与数据版本', '改一个超参看结果是否与论文一致'],
            deliverable: '复现 checklist + 一份复现记录',
            resources: [{ label: '深度学习调参手册', url: 'https://github.com/google-research/tuning_playbook' }, { label: 'PyTorch 论文', url: 'https://arxiv.org/abs/1912.01703' }]
          },
          {
            week: 6,
            title: 'Transformer 基础',
            goal: '理解注意力机制并动手实现一次',
            tasks: ['从零实现缩放点积注意力与多头注意力', '读 Transformer 论文，画出信息流图', '在小数据集上微调一个预训练模型'],
            deliverable: '注意力实现 notebook + 结构图',
            resources: [{ label: 'Transformer 论文', url: 'https://arxiv.org/abs/1706.03762' }, { label: '斯坦福 CS231n', url: 'https://cs231n.stanford.edu/' }]
          },
          {
            week: 7,
            title: '算力、服务器与部署',
            goal: '能在实验室服务器上安全高效地跑实验',
            tasks: ['学会 SSH、tmux 与 GPU 占用查看', '写一个 Slurm 或 nohup 作业脚本并排队', '把模型导出 ONNX，写一个推理脚本'],
            deliverable: '服务器作业脚本 + 推理 demo',
            resources: [{ label: 'PyTorch 官方教程', url: 'https://pytorch.org/tutorials/' }, { label: 'Weights & Biases', url: 'https://wandb.ai/' }]
          },
          {
            week: 8,
            title: '小项目：复现一篇论文的训练部分',
            goal: '用工程规范交付一次完整复现',
            tasks: ['选一篇有官方代码的论文，复现训练与主要指标', '写 README、环境文件与一键运行脚本', '做 10 分钟汇报，讲清偏差与原因'],
            deliverable: '复现仓库 + 对比报告 + 汇报',
            resources: [{ label: '深度学习调参手册', url: 'https://github.com/google-research/tuning_playbook' }, { label: '斯坦福 CS231n', url: 'https://cs231n.stanford.edu/' }]
          }
        ],
        papers: [
          {
            id: 'resnet2016',
            title: 'Deep Residual Learning for Image Recognition',
            authors: 'He et al.', year: 2016, venue: 'CVPR 2016',
            url: 'https://arxiv.org/abs/1512.03385',
            why: '残差连接是现代网络底座，必读且好懂', level: '入门', kind: '经典', tags: ['ResNet', 'CNN'],
            code: 'https://github.com/KaimingHe/deep-residual-networks'
          },
          {
            id: 'adam2015',
            title: 'Adam: A Method for Stochastic Optimization',
            authors: 'Kingma & Ba', year: 2015, venue: 'ICLR 2015',
            url: 'https://arxiv.org/abs/1412.6980',
            why: '默认优化器背后的假设，调参前先读懂', level: '入门', kind: '经典', tags: ['optimizer', 'Adam'],
            code: ''
          },
          {
            id: 'transformer2017',
            title: 'Attention Is All You Need',
            authors: 'Vaswani et al.', year: 2017, venue: 'NeurIPS 2017',
            url: 'https://arxiv.org/abs/1706.03762',
            why: 'EEG 与医学基础模型都建在 Transformer 上', level: '进阶', kind: '经典', tags: ['Transformer', 'attention'],
            code: ''
          },
          {
            id: 'pytorch2019',
            title: 'PyTorch: An Imperative Style, High-Performance Deep Learning Library',
            authors: 'Paszke et al.', year: 2019, venue: 'NeurIPS 2019',
            url: 'https://arxiv.org/abs/1912.01703',
            why: '懂点框架原理，debug 时知道该看哪一层', level: '进阶', kind: '经典', tags: ['PyTorch', 'framework'],
            code: 'https://github.com/pytorch/pytorch'
          },
          {
            id: 'lecun2015',
            title: 'Deep learning',
            authors: 'LeCun, Bengio & Hinton', year: 2015, venue: 'Nature',
            url: 'https://doi.org/10.1038/nature14539',
            why: '三巨头写的总览，给非 CS 背景补一张地图', level: '入门', kind: '综述', tags: ['deep learning', 'review'],
            code: ''
          },
          {
            id: 'batchnorm2015',
            title: 'Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift',
            authors: 'Ioffe & Szegedy', year: 2015, venue: 'ICML 2015',
            url: 'https://arxiv.org/abs/1502.03167',
            why: '训练不稳时的第一根救命稻草，原理要清楚', level: '进阶', kind: '经典', tags: ['normalization', 'training'],
            code: ''
          }
        ],
        datasets: [
          { name: 'CIFAR-10', url: 'https://docs.pytorch.org/vision/stable/generated/torchvision.datasets.CIFAR10.html', why: '一行代码下载，先把它练到 90% 再谈研究', scale: '6 万张 32x32 彩色图', level: '入门' },
          { name: 'Fashion-MNIST', url: 'https://github.com/zalandoresearch/fashion-mnist', why: '比 MNIST 难一点，适合练训练循环与增广', scale: '7 万张 28x28 灰度图', level: '入门' },
          { name: 'Kaggle Datasets', url: 'https://www.kaggle.com/datasets', why: '竞赛与公开数据集中转站，复现论文时找数据快', scale: '数万数据集 · 含竞赛数据', level: '进阶' }
        ],
        tools: [
          { name: 'PyTorch', url: 'https://pytorch.org/', why: '组里与论文代码的事实标准，先精通它', install: 'pip install torch' },
          { name: 'Weights & Biases', url: 'https://wandb.ai/', why: '实验日志与对比图自动生成，周报直接截图', install: 'pip install wandb' },
          { name: 'Hydra', url: 'https://hydra.cc/', why: '配置文件管理超参，复现实验不再改代码', install: 'pip install hydra-core' }
        ],
        courses: [
          { title: 'CS231n: Deep Learning for Computer Vision', platform: 'Stanford', url: 'https://cs231n.stanford.edu/', why: '系统补深度学习理论，作业比视频更值钱', hours: '约 40 小时', level: '入门' },
          { title: 'Practical Deep Learning for Coders', platform: 'fast.ai', url: 'https://course.fast.ai/', why: '先跑通再理解，适合通勤时看一节', hours: '约 15 小时', level: '入门' },
          { title: 'MIT 6.S191: Introduction to Deep Learning', platform: 'MIT', url: 'https://introtodeeplearning.com/', why: '每年一月最新一期，寒假集中刷完', hours: '约 10 小时', level: '进阶' }
        ]
      }
    ],
    searchLinks: [
      { label: 'arXiv', url: 'https://arxiv.org/', why: '预印本第一站，扫 cs.LG 与 q-bio.NC 新论文' },
      { label: 'Google Scholar', url: 'https://scholar.google.com/', why: '看引用与被引，判断一篇论文值不值得精读' },
      { label: 'PubMed', url: 'https://pubmed.ncbi.nlm.nih.gov/', why: '临床与生医检索，给医学 AI 结论找医学依据' },
      { label: '中国知网', url: 'https://www.cnki.net/', why: '中文综述与学位论文，快速补国内研究脉络' },
      { label: 'Semantic Scholar', url: 'https://www.semanticscholar.org/', why: '看引用网络与相关工作，快速判断一篇值不值得读' },
      { label: 'Connected Papers', url: 'https://www.connectedpapers.com/', why: '一张图看清论文上下游，选题找 gap 很快' }
    ],
    newsSources: [
      { name: 'NCC Lab 主页（刘导师老师）', url: 'https://faculty.sustech.edu.cn/liuqy/', why: '课题组动态、方向与招生信息，别错过内部机会', freq: '每周' },
      { name: 'arXiv q-bio.NC 最新', url: 'https://arxiv.org/list/q-bio.NC/recent', why: '神经计算新预印本，10 分钟扫一遍标题', freq: '每两天' },
      { name: 'Nature Neuroscience', url: 'https://www.nature.com/neuro/', why: '顶刊神经科学，训练什么叫好问题', freq: '每周' },
      { name: 'MICCAI Society', url: 'https://miccai.org/', why: '医学影像顶会，截稿与教程都跟她的方向相关', freq: '每年' },
      { name: '机器之心', url: 'https://www.jiqizhixin.com/', why: '中文 AI 资讯，通勤时看两条保持行业感', freq: '每天' }
    ],
    labNotes: [
      { title: '读论文先读三样，再决定要不要精读', detail: '先看摘要、所有图表和结论，15 分钟判断相关性；值得读再回头啃方法。把判断理由写一行，攒够 30 篇就有选题感觉。', tag: '读论文' },
      { title: '组会汇报用一页三块', detail: '一页写清「问题是什么、我做了什么、下一步要什么」，控制在 10 分钟；备 3 页细节页，等被问到再翻。', tag: '组会' },
      { title: '复现先锁环境再碰代码', detail: '记下 Python、PyTorch、CUDA 版本与数据版本，固定随机种子；先跑通作者命令，再改任何一行。', tag: '复现' },
      { title: '问导师问题前自己先给方案', detail: '带着「我试过 A 和 B、现象是这样、我倾向 C」去问；导师时间贵，选择题比问答题好回答。', tag: '沟通' },
      { title: '每周五一页周报发给导师', detail: '三块：本周完成、卡在哪里、下周计划；附上实验编号与图表链接。坚持两个月，导师会主动给你资源。', tag: '沟通' },
      { title: '实验记录只放一个地方', detail: '日期、目的、命令、随机种子、结果、结论，五要素齐全；把 W&B 的 run 链接抄进去，三个月后能救你一命。', tag: '实验记录' },
      { title: '代码规范从第一天开始', detail: '小步 commit、写清 message、README 与运行说明齐全；别在 notebook 里跑正式实验，脚本化才可复现。', tag: '代码规范' },
      { title: '实习与科研用时间块隔开', detail: '工作日晚上留给科研 2 小时，周末留半天整块推进；实习任务在公司解决，别把两件事混在同一晚。', tag: '时间管理' },
      { title: '先和师兄师姐对齐接口再动手', detail: '数据格式、标签定义、评价指标、baseline 版本四项先对齐；接口错了，跑得再快也是白跑。', tag: '协作' },
      { title: '碎片时间只做三件事', detail: '看标题、存链接、写一行「对我有什么用」；真正的精读留给整块时间，别在通勤时啃公式。', tag: '碎片时间' }
    ]
  };
});
