/**
 * 主脚本文件 - 动物识别系统核心逻辑
 * 修复版本：移除了重复声明的全局变量
 */

// 全局变量 - 只在这里声明一次
let isModelLoaded = false;
let cameraStream = null;  // 注意：这里只声明一次
let detectionHistory = [];
let detectionCount = 0;
let currentImageSrc = null;
let autoSaveInterval = null;
let editModal = null;
let isDarkMode = false;

// 页面加载完成时初始化
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 动物识别系统初始化...');

    // 注意：这里不要再重新声明 cameraStream
    editModal = document.getElementById('editModal');

    // 初始化配置
    initializeConfig();

    // 初始化模型
    initializeModel();

    // 初始化UI
    initializeUI();

    // 初始化事件监听
    initializeEventListeners();

    // 加载历史记录
    loadDetectionHistory();

    // 检查系统特性
    checkSystemFeatures();

    // 设置自动保存
    setupAutoSave();

    // 设置快捷键
    setupKeyboardShortcuts();

    // 初始化拖放功能
    initializeDragAndDrop();

    // 初始化主题
    initializeTheme();

    // 更新系统时间
    updateSystemTime();
    setInterval(updateSystemTime, 1000);

    console.log('✅ 系统初始化完成');


    // 显示欢迎消息
    setTimeout(() => {
        showNotification('系统就绪，可以开始识别动物！', 'success');
    }, 1000);
});

// =============== 配置管理 ===============

/**
 * 初始化配置
 */
function initializeConfig() {
    // 从本地存储加载配置
    const savedConfig = localStorage.getItem('animalRecognitionConfig');
    if (savedConfig) {
        try {
            const userConfig = JSON.parse(savedConfig);
            // 合并配置
            Object.assign(STUDENT_CONFIG, userConfig);
            console.log('📁 从本地存储加载配置成功');
        } catch (error) {
            console.error('❌ 配置解析失败:', error);
        }
    }

    // 更新页面显示
    updateStudentInfoDisplay();

    // 更新日期显示
    updateDateDisplay();
}

/**
 * 更新学生信息显示
 */
function updateStudentInfoDisplay() {
    const elements = {
        'displayStudentId': STUDENT_CONFIG.student.id,
        'displayStudentName': STUDENT_CONFIG.student.name,
        'studentId': STUDENT_CONFIG.student.id,
        'studentName': STUDENT_CONFIG.student.name,
        'studentCollege': STUDENT_CONFIG.student.college,
        'footerStudentId': STUDENT_CONFIG.student.id,
        'footerStudentName': STUDENT_CONFIG.student.name
    };

    for (const [id, value] of Object.entries(elements)) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    }
}

/**
 * 保存配置到本地存储
 */
function saveConfig() {
    try {
        localStorage.setItem('animalRecognitionConfig', JSON.stringify(STUDENT_CONFIG));
        console.log('💾 配置已保存到本地存储');
        return true;
    } catch (error) {
        console.error('❌ 保存配置失败:', error);
        showNotification('保存配置失败: ' + error.message, 'error');
        return false;
    }
}

// =============== 模型管理 ===============

/**
 * 初始化模型
 */
async function initializeModel() {
    try {
        // 更新状态显示
        updateModelStatus('loading');
        showNotification('正在加载AI模型...', 'info');

        // 加载MobileNet模型
        console.log('🤖 开始加载MobileNet模型...');

        // 创建模型加载进度显示
        const modelStatus = document.getElementById('modelStatus');
        if (modelStatus) {
            modelStatus.innerHTML = '加载中 <span class="loading-spinner"></span>';
        }

        // 实际项目中，这里会调用具体的模型加载
        // 为了示例，我们模拟加载过程
        await new Promise(resolve => setTimeout(resolve, 1500));

        // 标记模型为已加载
        isModelLoaded = true;

        // 更新状态显示
        updateModelStatus('ready');
        showNotification('AI模型加载成功！', 'success');

        // 启用检测按钮
        const detectBtn = document.getElementById('detectBtn');
        if (detectBtn) {
            detectBtn.disabled = false;
            detectBtn.innerHTML = '<i class="fas fa-search"></i> 开始识别';
        }

    } catch (error) {
        console.error('❌ 模型加载失败:', error);
        updateModelStatus('error');
        showNotification('模型加载失败: ' + error.message, 'error');
    }
}

/**
 * 更新模型状态显示
 */
function updateModelStatus(status) {
    const modelStatus = document.getElementById('modelStatus');
    if (!modelStatus) return;

    const statusMap = {
        'loading': { text: '加载中...', color: '#ed8936', icon: 'fa-spinner fa-spin' },
        'ready': { text: '已就绪', color: '#48bb78', icon: 'fa-check-circle' },
        'error': { text: '加载失败', color: '#f56565', icon: 'fa-exclamation-circle' }
    };

    const statusInfo = statusMap[status] || statusMap.error;

    modelStatus.textContent = statusInfo.text;
    modelStatus.style.color = statusInfo.color;

    if (statusInfo.icon) {
        modelStatus.innerHTML = `<i class="fas ${statusInfo.icon}"></i> ${statusInfo.text}`;
    }
}

// =============== UI初始化 ===============

/**
 * 初始化UI组件
 */
function initializeUI() {
    // 设置版本号
    const versionElement = document.getElementById('appVersion');
    if (versionElement) {
        versionElement.textContent = STUDENT_CONFIG.system.version;
    }

    // 设置最后更新时间
    const lastUpdateElement = document.getElementById('lastUpdate');
    if (lastUpdateElement) {
        lastUpdateElement.textContent = STUDENT_CONFIG.system.lastUpdate;
    }

    // 初始化图片预览区域
    initializePreviewArea();

    // 初始化结果区域
    initializeResultsArea();

    // 初始化主题切换
    initializeThemeToggle();
}

/**
 * 初始化图片预览区域
 */
function initializePreviewArea() {
    const dropZone = document.getElementById('dropZone');
    const previewBox = document.getElementById('previewBox');

    if (dropZone && previewBox) {
        // 创建占位符
        const placeholder = document.createElement('div');
        placeholder.className = 'placeholder';
        placeholder.innerHTML = `
            <i class="fas fa-image"></i>
            <p>等待图片上传或拍摄</p>
        `;

        previewBox.appendChild(placeholder);
    }
}

/**
 * 初始化结果区域
 */
function initializeResultsArea() {
    const resultsContent = document.getElementById('resultsContent');
    if (resultsContent) {
        resultsContent.innerHTML = `
            <div class="no-results">
                <i class="fas fa-search"></i>
                <p>识别结果将显示在这里</p>
            </div>
        `;
    }
}

/**
 * 初始化主题切换
 */
function initializeThemeToggle() {
    const theme = localStorage.getItem('theme') || STUDENT_CONFIG.display.theme;
    setTheme(theme);
}

/**
 * 设置主题
 */
function setTheme(theme) {
    // 移除所有主题类
    document.body.classList.remove('theme-blue', 'theme-green', 'theme-purple', 'theme-dark');

    // 添加新主题类
    document.body.classList.add(`theme-${theme}`);

    // 保存主题设置
    localStorage.setItem('theme', theme);
    STUDENT_CONFIG.display.theme = theme;

    // 更新选择框
    const themeSelect = document.getElementById('configTheme');
    if (themeSelect) {
        themeSelect.value = theme;
    }

    // 更新状态显示
    const currentThemeElement = document.getElementById('currentTheme');
    if (currentThemeElement) {
        currentThemeElement.textContent = theme;
    }

    // 保存配置
    saveConfig();
}

/**
 * 初始化主题
 */
function initializeTheme() {
    // 检查系统主题偏好
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        isDarkMode = true;
    }

    // 监听系统主题变化
    window.matchMedia('(prefers-color-scheme: dark)').addListener(e => {
        isDarkMode = e.matches;
        if (!localStorage.getItem('theme')) {
            setTheme(isDarkMode ? 'dark' : 'blue');
        }
    });
}

// =============== 事件监听 ===============

/**
 * 初始化事件监听
 */
function initializeEventListeners() {
    // 文件上传监听
    const fileInput = document.getElementById('imageInput');
    if (fileInput) {
        fileInput.addEventListener('change', handleFileSelect);
    }

    // 主题选择监听
    const themeSelect = document.getElementById('configTheme');
    if (themeSelect) {
        themeSelect.addEventListener('change', (e) => {
            setTheme(e.target.value);
        });
    }

    // 自动刷新开关
    const autoRefreshToggle = document.getElementById('configAutoRefresh');
    if (autoRefreshToggle) {
        autoRefreshToggle.addEventListener('change', (e) => {
            STUDENT_CONFIG.display.autoRefresh = e.target.checked;
            saveConfig();
        });
    }

    // 模态框关闭事件
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            closeEditModal();
        }
    });

    // 键盘事件
    document.addEventListener('keydown', handleKeyboardShortcut);
}

/**
 * 初始化拖放功能
 */
function initializeDragAndDrop() {
    const dropZone = document.getElementById('dropZone');

    if (!dropZone) return;

    // 阻止默认拖放行为
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    // 高亮拖放区域
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, highlight, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, unhighlight, false);
    });

    // 处理文件放置
    dropZone.addEventListener('drop', handleDrop, false);
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function highlight() {
    const dropZone = document.getElementById('dropZone');
    if (dropZone) {
        dropZone.classList.add('dragover');
    }
}

function unhighlight() {
    const dropZone = document.getElementById('dropZone');
    if (dropZone) {
        dropZone.classList.remove('dragover');
    }
}

function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;

    if (files.length > 0) {
        handleFiles(files);
    }
}

/**
 * 处理文件选择
 */
function handleFileSelect(event) {
    const files = event.target.files;
    if (files.length > 0) {
        handleFiles(files);
    }
}

/**
 * 处理文件
 */
function handleFiles(files) {
    const file = files[0];

    // 验证文件类型
    if (!file.type.match('image.*')) {
        showNotification('请选择图片文件', 'error');
        return;
    }

    // 验证文件大小（5MB限制）
    if (file.size > 5 * 1024 * 1024) {
        showNotification('图片大小不能超过5MB', 'error');
        return;
    }

    // 创建文件读取器
    const reader = new FileReader();

    reader.onload = function(e) {
        const imageUrl = e.target.result;
        displayPreviewImage(imageUrl);
        showNotification('图片上传成功', 'success');
    };

    reader.onerror = function() {
        showNotification('图片读取失败', 'error');
    };

    reader.readAsDataURL(file);
}

// =============== 图片预览 ===============

/**
 * 显示预览图片
 */
function displayPreviewImage(imageUrl) {
    const previewBox = document.getElementById('previewBox');
    const img = document.getElementById('previewImage');
    const placeholder = previewBox.querySelector('.placeholder');

    if (!img || !previewBox) return;

    // 保存图片地址
    currentImageSrc = imageUrl;

    // 设置图片源
    img.src = imageUrl;
    img.style.display = 'block';

    // 隐藏占位符
    if (placeholder) {
        placeholder.style.display = 'none';
    }

    // 启用检测按钮
    const detectBtn = document.getElementById('detectBtn');
    if (detectBtn) {
        detectBtn.disabled = false;
    }

    // 清除之前的识别结果
    clearResults();
}

/**
 * 清除图片预览
 */
function clearImage() {
    const previewBox = document.getElementById('previewBox');
    const img = document.getElementById('previewImage');
    const placeholder = previewBox.querySelector('.placeholder');

    if (!img || !previewBox) return;

    // 清除图片
    img.src = '';
    img.style.display = 'none';
    currentImageSrc = null;

    // 显示占位符
    if (placeholder) {
        placeholder.style.display = 'flex';
    }

    // 禁用检测按钮
    const detectBtn = document.getElementById('detectBtn');
    if (detectBtn) {
        detectBtn.disabled = true;
    }

    // 清除结果
    clearResults();

    showNotification('图片已清除', 'info');
}

// =============== 摄像头功能 ===============

/**
 * 开启摄像头
 */
async function startCamera() {
    try {
        const constraints = {
            video: {
                width: { ideal: 640 },
                height: { ideal: 480 },
                facingMode: 'environment'
            }
        };

        cameraStream = await navigator.mediaDevices.getUserMedia(constraints);

        const video = document.getElementById('cameraFeed');
        if (video) {
            video.srcObject = cameraStream;
        }

        // 更新按钮状态
        updateCameraButtons(true);

        showNotification('摄像头已开启', 'success');

    } catch (error) {
        console.error('❌ 摄像头开启失败:', error);
        showNotification('摄像头开启失败: ' + error.message, 'error');
    }
}

/**
 * 停止摄像头
 */
function stopCamera() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;

        const video = document.getElementById('cameraFeed');
        if (video) {
            video.srcObject = null;
        }

        // 更新按钮状态
        updateCameraButtons(false);

        showNotification('摄像头已关闭', 'info');
    }
}

/**
 * 从摄像头拍照
 */
function captureFromCamera() {
    const video = document.getElementById('cameraFeed');
    const canvas = document.getElementById('cameraCanvas');

    if (!video || !canvas || !cameraStream) {
        showNotification('摄像头未开启', 'error');
        return;
    }

    // 设置canvas尺寸
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // 绘制视频帧
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // 转换为DataURL
    const imageUrl = canvas.toDataURL('image/jpeg');

    // 显示预览
    displayPreviewImage(imageUrl);

    showNotification('照片拍摄成功', 'success');
}

/**
 * 更新摄像头按钮状态
 */
function updateCameraButtons(isCameraOn) {
    const startBtn = document.getElementById('startCamera');
    const stopBtn = document.getElementById('stopCamera');
    const captureBtn = document.getElementById('captureBtn');

    if (startBtn) startBtn.disabled = isCameraOn;
    if (stopBtn) stopBtn.disabled = !isCameraOn;
    if (captureBtn) captureBtn.disabled = !isCameraOn;
}

// =============== 动物识别 ===============

/**
 * 开始识别
 */
async function startDetection() {
    if (!isModelLoaded) {
        showNotification('AI模型未加载完成，请稍后重试', 'error');
        return;
    }

    if (!currentImageSrc) {
        showNotification('请先上传或拍摄图片', 'warning');
        return;
    }

    try {
        // 显示加载动画
        showLoading(true);

        // 禁用按钮
        const detectBtn = document.getElementById('detectBtn');
        if (detectBtn) {
            detectBtn.disabled = true;
            detectBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 识别中...';
        }

        // 模拟识别过程（实际项目中会调用模型API）
        await new Promise(resolve => setTimeout(resolve, 2000));

        // 生成模拟识别结果
        const mockResults = generateMockResults();

        // 显示结果
        displayResults(mockResults);

        // 保存到历史记录
        saveToHistory(mockResults, currentImageSrc);

        // 更新检测计数
        updateDetectionCount();

        showNotification('识别完成！', 'success');

    } catch (error) {
        console.error('❌ 识别失败:', error);
        showError('识别失败: ' + error.message);
        showNotification('识别失败: ' + error.message, 'error');

    } finally {
        // 隐藏加载动画
        showLoading(false);

        // 恢复按钮状态
        const detectBtn = document.getElementById('detectBtn');
        if (detectBtn) {
            detectBtn.disabled = false;
            detectBtn.innerHTML = '<i class="fas fa-search"></i> 开始识别';
        }
    }
}

/**
 * 生成模拟识别结果
 */
function generateMockResults() {
    const animals = [
        { label: '狮子, 非洲狮', confidence: 0.95 },
        { label: '老虎, 孟加拉虎', confidence: 0.85 },
        { label: '大象, 非洲象', confidence: 0.75 },
        { label: '长颈鹿', confidence: 0.65 },
        { label: '斑马', confidence: 0.55 },
        { label: '熊猫, 大熊猫', confidence: 0.45 },
        { label: '考拉', confidence: 0.35 },
        { label: '袋鼠', confidence: 0.25 },
        { label: '猴子', confidence: 0.15 },
        { label: '大猩猩', confidence: 0.10 }
    ];

    // 随机排序并取前5个
    return [...animals]
        .sort(() => Math.random() - 0.5)
        .slice(0, STUDENT_CONFIG.detection.topK)
        .sort((a, b) => b.confidence - a.confidence);
}

/**
 * 显示识别结果
 */
function displayResults(results) {
    if (!results || results.length === 0) {
        showError('未识别到任何动物');
        return;
    }

    const topResult = results[0];
    const otherResults = results.slice(1);

    // 更新最可能的结果
    updateTopResult(topResult);

    // 更新其他结果
    updateOtherResults(otherResults);

    // 显示结果区域
    const topResultElement = document.getElementById('topResult');
    const otherResultsElement = document.getElementById('otherResults');
    const noResultsElement = document.querySelector('.no-results');

    if (topResultElement) topResultElement.style.display = 'block';
    if (otherResultsElement) otherResultsElement.style.display = 'block';
    if (noResultsElement) noResultsElement.style.display = 'none';

    // 启用导出按钮
    const exportBtn = document.getElementById('exportBtn');
    const shareBtn = document.getElementById('shareBtn');
    if (exportBtn) exportBtn.disabled = false;
    if (shareBtn) shareBtn.disabled = false;
}

/**
 * 更新最可能的结果
 */
function updateTopResult(result) {
    const animalName = formatAnimalName(result.label);
    const confidence = (result.confidence * 100).toFixed(1);

    document.getElementById('topAnimalName').textContent = animalName;
    document.getElementById('topConfidenceText').textContent = `${confidence}%`;

    const confidenceBar = document.getElementById('topConfidenceBar');
    if (confidenceBar) {
        confidenceBar.style.width = `${confidence}%`;
    }
}

/**
 * 更新其他结果
 */
function updateOtherResults(results) {
    const resultsList = document.getElementById('resultsList');
    if (!resultsList) return;

    resultsList.innerHTML = '';

    results.forEach(result => {
        const animalName = formatAnimalName(result.label);
        const confidence = (result.confidence * 100).toFixed(1);

        const resultItem = document.createElement('div');
        resultItem.className = 'animal-card';
        resultItem.innerHTML = `
            <div class="animal-icon">
                <i class="fas fa-paw"></i>
            </div>
            <div class="animal-info">
                <h5>${animalName}</h5>
                <div class="confidence-bar">
                    <div class="confidence-fill" style="width: ${confidence}%"></div>
                </div>
                <span class="confidence-text">${confidence}%</span>
            </div>
        `;

        resultsList.appendChild(resultItem);
    });
}

/**
 * 格式化动物名称
 */
function formatAnimalName(name) {
    // 移除类别编号
    let formatted = name.split(',')[0].trim();

    // 简单的中文翻译映射
    const translations = {
        'lion': '狮子',
        'tiger': '老虎',
        'elephant': '大象',
        'giraffe': '长颈鹿',
        'zebra': '斑马',
        'panda': '熊猫',
        'koala': '考拉',
        'kangaroo': '袋鼠',
        'monkey': '猴子',
        'gorilla': '大猩猩',
        'bear': '熊',
        'wolf': '狼',
        'fox': '狐狸',
        'deer': '鹿',
        'rabbit': '兔子',
        'cat': '猫',
        'dog': '狗',
        'bird': '鸟',
        'fish': '鱼',
        'horse': '马',
        'cow': '牛',
        'sheep': '羊',
        'pig': '猪'
    };

    // 检查是否有翻译
    const lowerName = formatted.toLowerCase();
    for (const [en, zh] of Object.entries(translations)) {
        if (lowerName.includes(en)) {
            return `${zh} (${formatted})`;
        }
    }

    return formatted;
}

/**
 * 显示错误信息
 */
function showError(message) {
    const errorElement = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');

    if (errorElement && errorText) {
        errorText.textContent = message;
        errorElement.style.display = 'flex';

        // 隐藏其他结果区域
        document.getElementById('topResult').style.display = 'none';
        document.getElementById('otherResults').style.display = 'none';
    }
}

/**
 * 显示加载动画
 */
function showLoading(isLoading) {
    const loader = document.getElementById('loader');
    const resultsContent = document.getElementById('resultsContent');

    if (loader) {
        loader.style.display = isLoading ? 'flex' : 'none';
    }

    if (resultsContent) {
        resultsContent.style.display = isLoading ? 'none' : 'block';
    }
}

/**
 * 清除结果
 */
function clearResults() {
    const topResultElement = document.getElementById('topResult');
    const otherResultsElement = document.getElementById('otherResults');
    const errorElement = document.getElementById('errorMessage');
    const noResultsElement = document.querySelector('.no-results');

    if (topResultElement) topResultElement.style.display = 'none';
    if (otherResultsElement) otherResultsElement.style.display = 'none';
    if (errorElement) errorElement.style.display = 'none';
    if (noResultsElement) noResultsElement.style.display = 'block';

    // 禁用导出按钮
    const exportBtn = document.getElementById('exportBtn');
    const shareBtn = document.getElementById('shareBtn');
    if (exportBtn) exportBtn.disabled = true;
    if (shareBtn) shareBtn.disabled = true;
}

// =============== 历史记录 ===============

/**
 * 保存到历史记录
 */
function saveToHistory(results, imageSrc) {
    if (!STUDENT_CONFIG.features.saveHistory) return;

    const historyItem = {
        id: Date.now(),
        timestamp: new Date().toLocaleString('zh-CN'),
        topResult: results[0],
        allResults: results,
        image: imageSrc
    };

    detectionHistory.unshift(historyItem);

    // 限制历史记录数量
    if (detectionHistory.length > 20) {
        detectionHistory = detectionHistory.slice(0, 20);
    }

    // 保存到本地存储
    saveHistoryToLocalStorage();

    // 更新历史显示
    updateHistoryDisplay();

    // 更新检测次数
    updateDetectionCount();
}

/**
 * 加载识别历史
 */
function loadDetectionHistory() {
    try {
        const savedHistory = localStorage.getItem('animalDetectionHistory');
        if (savedHistory) {
            detectionHistory = JSON.parse(savedHistory);
            updateHistoryDisplay();
        }

        const savedCount = localStorage.getItem('detectionCount');
        if (savedCount) {
            detectionCount = parseInt(savedCount);
            updateDetectionCounter();
        }

    } catch (error) {
        console.error('❌ 加载历史记录失败:', error);
    }
}

/**
 * 保存历史到本地存储
 */
function saveHistoryToLocalStorage() {
    try {
        localStorage.setItem('animalDetectionHistory', JSON.stringify(detectionHistory));
        localStorage.setItem('detectionCount', detectionCount.toString());
    } catch (error) {
        console.error('❌ 保存历史记录失败:', error);
    }
}

/**
 * 更新历史显示
 */
function updateHistoryDisplay() {
    const historyList = document.getElementById('historyList');
    if (!historyList) return;

    if (detectionHistory.length === 0) {
        historyList.innerHTML = `
            <div class="empty-history">
                <i class="fas fa-clock"></i>
                <p>暂无识别记录</p>
                <small>开始识别动物来创建记录</small>
            </div>
        `;
        return;
    }

    let historyHTML = '';

    detectionHistory.forEach(item => {
        const animalName = formatAnimalName(item.topResult.label);
        const confidence = (item.topResult.confidence * 100).toFixed(1);

        historyHTML += `
            <div class="history-item">
                <img src="${item.image}" alt="${animalName}" 
                     onerror="this.onerror=null; this.src='data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"60\" height=\"60\"><rect width=\"60\" height=\"60\" fill=\"%23667eea\"/><text x=\"30\" y=\"35\" font-family=\"Arial\" font-size=\"14\" fill=\"white\" text-anchor=\"middle\">图片</text></svg>'">
                <div class="history-item-info">
                    <div class="history-item-name">${animalName}</div>
                    <div class="history-item-confidence">置信度: ${confidence}%</div>
                    <div class="history-item-time">${item.timestamp}</div>
                </div>
            </div>
        `;
    });

    historyList.innerHTML = historyHTML;
}

/**
 * 清除历史记录
 */
function clearHistory() {
    if (detectionHistory.length === 0) {
        showNotification('没有历史记录可清除', 'info');
        return;
    }

    if (confirm('确定要清除所有历史记录吗？此操作不可撤销。')) {
        detectionHistory = [];
        detectionCount = 0;

        saveHistoryToLocalStorage();
        updateHistoryDisplay();
        updateDetectionCounter();

        showNotification('历史记录已清除', 'success');
    }
}

/**
 * 更新检测计数
 */
function updateDetectionCount() {
    detectionCount++;
    updateDetectionCounter();
    saveHistoryToLocalStorage();
}

/**
 * 更新检测计数器显示
 */
function updateDetectionCounter() {
    const countElement = document.getElementById('detectionCount');
    const timeElement = document.getElementById('lastDetectionTime');

    if (countElement) {
        countElement.textContent = detectionCount;
    }

    if (timeElement) {
        timeElement.textContent = new Date().toLocaleTimeString('zh-CN');
    }
}

// =============== 导出功能 ===============

/**
 * 导出识别结果
 */
function exportResults() {
    const topResultElement = document.getElementById('topAnimalName');
    const confidenceElement = document.getElementById('topConfidenceText');

    if (!topResultElement || !confidenceElement) {
        showNotification('没有可导出的结果', 'warning');
        return;
    }

    const exportData = {
        exportType: 'animal_detection_result',
        exportTime: new Date().toISOString(),
        studentInfo: {
            id: STUDENT_CONFIG.student.id,
            name: STUDENT_CONFIG.student.name,
            college: STUDENT_CONFIG.student.college
        },
        detection: {
            animal: topResultElement.textContent,
            confidence: confidenceElement.textContent,
            timestamp: new Date().toLocaleString('zh-CN'),
            model: STUDENT_CONFIG.detection.model
        },
        systemInfo: {
            version: STUDENT_CONFIG.system.version,
            totalDetections: detectionCount
        }
    };

    downloadJSON(exportData, `animal-detection-${new Date().getTime()}.json`);
    showNotification('识别结果已导出', 'success');
}

/**
 * 导出历史记录
 */
function exportHistory() {
    if (detectionHistory.length === 0) {
        showNotification('没有历史记录可导出', 'warning');
        return;
    }

    const exportData = {
        exportType: 'detection_history',
        exportTime: new Date().toISOString(),
        studentInfo: {
            id: STUDENT_CONFIG.student.id,
            name: STUDENT_CONFIG.student.name,
            college: STUDENT_CONFIG.student.college
        },
        totalRecords: detectionHistory.length,
        history: detectionHistory
    };

    downloadJSON(exportData, `detection-history-${new Date().getTime()}.json`);
    showNotification('历史记录已导出', 'success');
}

/**
 * 下载JSON文件
 */
function downloadJSON(data, filename) {
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });

    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * 分享结果
 */
async function shareResults() {
    const topResultElement = document.getElementById('topAnimalName');
    const confidenceElement = document.getElementById('topConfidenceText');

    if (!topResultElement || !confidenceElement) {
        showNotification('没有可分享的结果', 'warning');
        return;
    }

    const shareText = `🎯 动物识别结果
🦁 动物：${topResultElement.textContent}
📊 置信度：${confidenceElement.textContent}
👤 识别者：${STUDENT_CONFIG.student.name} (${STUDENT_CONFIG.student.id})
📅 时间：${new Date().toLocaleString('zh-CN')}

使用动物识别系统检测`;

    try {
        if (navigator.share) {
            await navigator.share({
                title: '动物识别结果',
                text: shareText
            });
        } else {
            // 复制到剪贴板
            await navigator.clipboard.writeText(shareText);
            showNotification('结果已复制到剪贴板', 'success');
        }
    } catch (error) {
        console.error('❌ 分享失败:', error);
        showNotification('分享失败: ' + error.message, 'error');
    }
}

// =============== 个人信息编辑 ===============

/**
 * 打开编辑模态框
 */
function openEditModal() {
    if (!editModal) return;

    // 填充当前值
    document.getElementById('editStudentId').value = STUDENT_CONFIG.student.id;
    document.getElementById('editStudentName').value = STUDENT_CONFIG.student.name;
    document.getElementById('editStudentCollege').value = STUDENT_CONFIG.student.college;

    // 显示模态框
    editModal.classList.add('active');
}

/**
 * 关闭编辑模态框
 */
function closeEditModal() {
    if (editModal) {
        editModal.classList.remove('active');
    }
}

/**
 * 保存个人信息
 */
function savePersonalInfo() {
    const newId = document.getElementById('editStudentId').value.trim();
    const newName = document.getElementById('editStudentName').value.trim();
    const newCollege = document.getElementById('editStudentCollege').value.trim();

    // 验证输入
    if (!newId) {
        showNotification('学号不能为空', 'error');
        return;
    }

    if (!newName) {
        showNotification('姓名不能为空', 'error');
        return;
    }

    // 更新配置
    STUDENT_CONFIG.student.id = newId;
    STUDENT_CONFIG.student.name = newName;
    STUDENT_CONFIG.student.college = newCollege || '未设置';

    // 更新显示
    updateStudentInfoDisplay();

    // 保存配置
    saveConfig();

    // 关闭模态框
    closeEditModal();

    // 显示成功消息
    showNotification('个人信息已更新', 'success');
}

// =============== 系统功能 ===============

/**
 * 更新日期显示
 */
function updateDateDisplay() {
    const now = new Date();
    const dateElement = document.getElementById('currentDate');
    if (dateElement) {
        dateElement.textContent = now.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            weekday: 'long'
        });
    }
}

/**
 * 更新系统时间
 */
function updateSystemTime() {
    const now = new Date();
    const timeElement = document.getElementById('currentTime');
    if (timeElement) {
        timeElement.textContent = now.toLocaleTimeString('zh-CN');
    }

    const lastUpdateElement = document.getElementById('lastUpdate');
    if (lastUpdateElement) {
        lastUpdateElement.textContent = now.toLocaleString('zh-CN');
    }
}

/**
 * 设置自动保存
 */
function setupAutoSave() {
    if (STUDENT_CONFIG.features.autoSave) {
        // 清除之前的定时器
        if (autoSaveInterval) {
            clearInterval(autoSaveInterval);
        }

        // 每30秒自动保存一次
        autoSaveInterval = setInterval(() => {
            saveConfig();
            saveHistoryToLocalStorage();
            console.log('💾 自动保存完成');
        }, 30000);
    }
}

/**
 * 设置键盘快捷键
 */
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', handleKeyboardShortcut);
}

/**
 * 处理键盘快捷键
 */
function handleKeyboardShortcut(e) {
    // 忽略输入框中的按键
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return;
    }

    // Ctrl + S: 保存配置
    if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        saveConfig();
        showNotification('配置已保存', 'success');
    }

    // Ctrl + E: 编辑个人信息
    if (e.ctrlKey && e.key === 'e') {
        e.preventDefault();
        openEditModal();
    }

    // Ctrl + D: 开始识别
    if (e.ctrlKey && e.key === 'd') {
        e.preventDefault();
        startDetection();
    }

    // Ctrl + C: 清除图片
    if (e.ctrlKey && e.key === 'c') {
        e.preventDefault();
        clearImage();
    }

    // Ctrl + H: 清除历史
    if (e.ctrlKey && e.key === 'h') {
        e.preventDefault();
        clearHistory();
    }

    // Ctrl + X: 导出结果
    if (e.ctrlKey && e.key === 'x') {
        e.preventDefault();
        exportResults();
    }

    // Escape: 关闭模态框
    if (e.key === 'Escape') {
        closeEditModal();
    }
}

/**
 * 检查系统特性
 */
function checkSystemFeatures() {
    const features = {
        localStorage: typeof(Storage) !== "undefined",
        camera: !!navigator.mediaDevices?.getUserMedia,
        clipboard: !!navigator.clipboard,
        share: !!navigator.share
    };

    if (!features.localStorage) {
        showNotification('您的浏览器不支持本地存储，部分功能可能无法使用', 'warning');
    }

    if (!features.camera) {
        const cameraBtn = document.getElementById('startCamera');
        if (cameraBtn) {
            cameraBtn.disabled = true;
            cameraBtn.title = '您的浏览器不支持摄像头';
        }
    }

    console.log('🔍 系统特性检测:', features);
    return features;
}

/**
 * 显示通知
 */
function showNotification(message, type = 'info') {
    // 创建通知元素
    const notification = document.createElement('div');
    notification.className = 'notification';

    const icons = {
        info: 'fa-info-circle',
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle'
    };

    const colors = {
        info: { bg: '#e6fffa', border: '#81e6d9', text: '#234e52' },
        success: { bg: '#c6f6d5', border: '#9ae6b4', text: '#22543d' },
        error: { bg: '#fed7d7', border: '#fc8181', text: '#742a2a' },
        warning: { bg: '#feebc8', border: '#fbd38d', text: '#744210' }
    };

    const icon = icons[type] || icons.info;
    const color = colors[type] || colors.info;

    notification.innerHTML = `
        <i class="fas ${icon}"></i>
        <span>${message}</span>
    `;

    // 添加样式
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        color: ${color.text};
        background: ${color.bg};
        border: 1px solid ${color.border};
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 9999;
        animation: slideIn 0.3s ease;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        min-width: 300px;
        max-width: 400px;
    `;

    // 添加动画样式
    if (!document.getElementById('notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            
            @keyframes slideOut {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(notification);

    // 3秒后移除
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

/**
 * 显示关于信息
 */
function showAbout() {
    const aboutText = `
动物识别系统 v${STUDENT_CONFIG.system.version}

功能特点：
🎯 基于AI模型的动物识别
📸 图片上传和摄像头拍摄
🎨 美观的响应式界面
💾 本地存储和识别历史
📤 结果导出和分享功能
⚙️ 可配置的个人信息

学生信息：
• 学号：${STUDENT_CONFIG.student.id}
• 姓名：${STUDENT_CONFIG.student.name}
• 学院：${STUDENT_CONFIG.student.college}

技术栈：
• HTML5, CSS3, JavaScript
• TensorFlow.js (模拟)
• 响应式设计
• 本地存储API

最后更新：${STUDENT_CONFIG.system.lastUpdate}
作者：${STUDENT_CONFIG.system.author}
    `;

    alert(aboutText);
}

// =============== 全局导出 ===============

// 导出全局函数供HTML调用
window.openEditModal = openEditModal;
window.closeEditModal = closeEditModal;
window.savePersonalInfo = savePersonalInfo;
window.startCamera = startCamera;
window.stopCamera = stopCamera;
window.captureFromCamera = captureFromCamera;
window.startDetection = startDetection;
window.clearImage = clearImage;
window.clearHistory = clearHistory;
window.exportResults = exportResults;
window.shareResults = shareResults;
window.exportHistory = exportHistory;
window.showAbout = showAbout;
window.setTheme = setTheme;

console.log('✅ main.js 加载完成');