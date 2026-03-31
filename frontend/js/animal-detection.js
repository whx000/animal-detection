/**
 * 动物识别模块
 * 使用TensorFlow.js和MobileNet模型
 */

// 全局变量
let model = null;
let cameraStream = null;
let detectionHistory = [];
let detectionCount = 0;

// 初始化模型
async function initializeModel() {
    try {
        // 显示加载状态
        document.getElementById('modelStatus').textContent = '加载中...';
        document.getElementById('modelStatus').style.color = '#ed8936';

        // 加载MobileNet模型
        console.log('开始加载MobileNet模型...');
        model = await ml5.imageClassifier('MobileNet');

        // 更新状态
        document.getElementById('modelStatus').textContent = '已就绪';
        document.getElementById('modelStatus').style.color = '#48bb78';

        console.log('模型加载成功');
        showMessage('模型加载成功，可以开始识别', 'success');

        // 启用检测按钮
        document.getElementById('detectBtn').disabled = false;

    } catch (error) {
        console.error('模型加载失败:', error);
        document.getElementById('modelStatus').textContent = '加载失败';
        document.getElementById('modelStatus').style.color = '#f56565';
        showMessage('模型加载失败: ' + error.message, 'error');
    }
}

// 处理图片上传
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // 验证文件类型
    if (!file.type.match('image.*')) {
        showMessage('请选择图片文件', 'error');
        return;
    }

    // 验证文件大小（5MB限制）
    if (file.size > 5 * 1024 * 1024) {
        showMessage('图片大小不能超过5MB', 'error');
        return;
    }

    // 预览图片
    const reader = new FileReader();
    reader.onload = function(e) {
        const img = document.getElementById('previewImage');
        const previewBox = document.getElementById('previewBox');
        const placeholder = previewBox.querySelector('.placeholder');

        img.src = e.target.result;
        img.style.display = 'block';

        if (placeholder) {
            placeholder.style.display = 'none';
        }

        // 启用检测按钮
        document.getElementById('detectBtn').disabled = false;

        showMessage('图片上传成功', 'success');
    };
    reader.readAsDataURL(file);
}

// 开启摄像头
async function startCamera() {
    try {
        // 请求摄像头权限
        const constraints = {
            video: {
                width: { ideal: 640 },
                height: { ideal: 480 },
                facingMode: 'environment' // 优先使用后置摄像头
            }
        };

        cameraStream = await navigator.mediaDevices.getUserMedia(constraints);
        const video = document.getElementById('cameraFeed');
        video.srcObject = cameraStream;

        // 更新按钮状态
        document.getElementById('startCamera').disabled = true;
        document.getElementById('stopCamera').disabled = false;
        document.getElementById('captureBtn').disabled = false;

        showMessage('摄像头已开启', 'success');

    } catch (error) {
        console.error('摄像头开启失败:', error);
        showMessage('摄像头开启失败: ' + error.message, 'error');
    }
}

// 停止摄像头
function stopCamera() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;

        const video = document.getElementById('cameraFeed');
        video.srcObject = null;

        // 更新按钮状态
        document.getElementById('startCamera').disabled = false;
        document.getElementById('stopCamera').disabled = true;
        document.getElementById('captureBtn').disabled = true;

        showMessage('摄像头已关闭', 'info');
    }
}

// 从摄像头拍照
function captureFromCamera() {
    const video = document.getElementById('cameraFeed');
    const canvas = document.getElementById('cameraCanvas');
    const previewBox = document.getElementById('previewBox');
    const placeholder = previewBox.querySelector('.placeholder');
    const img = document.getElementById('previewImage');

    // 设置canvas尺寸与视频一致
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // 绘制视频帧到canvas
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // 转换为DataURL并显示
    const dataUrl = canvas.toDataURL('image/jpeg');
    img.src = dataUrl;
    img.style.display = 'block';

    if (placeholder) {
        placeholder.style.display = 'none';
    }

    // 启用检测按钮
    document.getElementById('detectBtn').disabled = false;

    showMessage('照片拍摄成功', 'success');
}

// 开始识别
async function startDetection() {
    if (!model) {
        showMessage('模型未加载完成，请稍后重试', 'error');
        return;
    }

    const img = document.getElementById('previewImage');
    if (!img.src || img.src.startsWith('data:,')) {
        showMessage('请先上传或拍摄图片', 'warning');
        return;
    }

    try {
        // 显示加载动画
        const loader = document.getElementById('loader');
        const resultsContent = document.getElementById('resultsContent');
        loader.style.display = 'flex';
        resultsContent.style.display = 'none';

        // 创建新的Image对象
        const image = new Image();
        image.src = img.src;

        // 等待图片加载
        await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = reject;
            setTimeout(() => reject(new Error('图片加载超时')), 5000);
        });

        // 进行预测
        console.log('开始识别...');
        const results = await model.classify(image);

        // 隐藏加载动画
        loader.style.display = 'none';
        resultsContent.style.display = 'block';

        // 显示结果
        displayResults(results);

        // 保存到历史记录
        saveToHistory(results, img.src);

        // 更新计数
        updateDetectionCount();

        showMessage('识别完成', 'success');

    } catch (error) {
        console.error('识别失败:', error);
        loader.style.display = 'none';
        showError('识别失败: ' + error.message);
        showMessage('识别失败: ' + error.message, 'error');
    }
}

// 显示识别结果
function displayResults(results) {
    // 显示最可能的结果
    const topResult = results[0];
    const topResultElement = document.getElementById('topResult');
    const otherResultsElement = document.getElementById('otherResults');
    const resultsList = document.getElementById('resultsList');

    // 更新最可能的结果
    document.getElementById('topAnimalName').textContent = formatAnimalName(topResult.label);
    document.getElementById('topConfidenceText').textContent =
        `${(topResult.confidence * 100).toFixed(1)}%`;

    const confidenceBar = document.getElementById('topConfidenceBar');
    confidenceBar.style.width = `${topResult.confidence * 100}%`;

    topResultElement.style.display = 'block';

    // 清空其他结果列表
    resultsList.innerHTML = '';

    // 添加其他结果
    const otherResults = results.slice(1, STUDENT_CONFIG.detection.topK);
    otherResults.forEach((result, index) => {
        const confidencePercent = (result.confidence * 100).toFixed(1);

        const resultItem = document.createElement('div');
        resultItem.className = 'animal-card';
        resultItem.innerHTML = `
            <div class="animal-icon">
                <i class="fas fa-paw"></i>
            </div>
            <div class="animal-info">
                <h5>${formatAnimalName(result.label)}</h5>
                <div class="confidence-bar">
                    <div class="confidence-fill" style="width: ${confidencePercent}%"></div>
                </div>
                <span class="confidence-text">${confidencePercent}%</span>
            </div>
        `;

        resultsList.appendChild(resultItem);
    });

    otherResultsElement.style.display = 'block';

    // 启用导出和分享按钮
    document.getElementById('exportBtn').disabled = false;
    document.getElementById('shareBtn').disabled = false;
}

// 格式化动物名称
function formatAnimalName(name) {
    // 移除类别编号和额外信息
    let formatted = name.split(',')[0];

    // 常见的动物名称翻译（可以根据需要扩展）
    const translations = {
        'tiger': '老虎',
        'lion': '狮子',
        'elephant': '大象',
        'giraffe': '长颈鹿',
        'zebra': '斑马',
        'panda': '熊猫',
        'koala': '考拉',
        'kangaroo': '袋鼠',
        'monkey': '猴子',
        'gorilla': '大猩猩',
        'dog': '狗',
        'cat': '猫',
        'bird': '鸟',
        'fish': '鱼',
        'horse': '马',
        'cow': '牛',
        'sheep': '羊',
        'pig': '猪',
        'rabbit': '兔子',
        'bear': '熊',
        'wolf': '狼',
        'fox': '狐狸',
        'deer': '鹿',
        'butterfly': '蝴蝶',
        'spider': '蜘蛛',
        'snake': '蛇',
        'frog': '青蛙',
        'turtle': '乌龟',
        'dolphin': '海豚',
        'whale': '鲸鱼',
        'shark': '鲨鱼',
        'octopus': '章鱼',
        'penguin': '企鹅',
        'owl': '猫头鹰',
        'eagle': '鹰'
    };

    // 检查是否有翻译
    const lowerName = formatted.toLowerCase();
    for (const [en, zh] of Object.entries(translations)) {
        if (lowerName.includes(en)) {
            return zh + ' (' + formatted + ')';
        }
    }

    return formatted;
}

// 显示错误信息
function showError(message) {
    const errorElement = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');
    const topResultElement = document.getElementById('topResult');
    const otherResultsElement = document.getElementById('otherResults');

    errorText.textContent = message;
    errorElement.style.display = 'flex';
    topResultElement.style.display = 'none';
    otherResultsElement.style.display = 'none';
}

// 保存到历史记录
function saveToHistory(results, imageSrc) {
    if (!STUDENT_CONFIG.features.saveHistory) return;

    const historyItem = {
        id: Date.now(),
        timestamp: new Date().toLocaleString('zh-CN'),
        topResult: results[0],
        allResults: results.slice(0, STUDENT_CONFIG.detection.topK),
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
}

// 更新历史显示
function updateHistoryDisplay() {
    const historyList = document.getElementById('historyList');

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
        const confidencePercent = (item.topResult.confidence * 100).toFixed(1);

        historyHTML += `
            <div class="history-item">
                <img src="${item.image}" alt="${item.topResult.label}" 
                     onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"60\" height=\"60\"><rect width=\"60\" height=\"60\" fill=\"%23667eea\"/><text x=\"30\" y=\"35\" font-family=\"Arial\" font-size=\"14\" fill=\"white\" text-anchor=\"middle\">图片</text></svg>'">
                <div class="history-item-info">
                    <div class="history-item-name">${formatAnimalName(item.topResult.label)}</div>
                    <div class="history-item-confidence">置信度: ${confidencePercent}%</div>
                    <div class="history-item-time">${item.timestamp}</div>
                </div>
            </div>
        `;
    });

    historyList.innerHTML = historyHTML;
}

// 更新检测计数
function updateDetectionCount() {
    detectionCount++;
    document.getElementById('detectionCount').textContent = detectionCount;
    document.getElementById('lastDetectionTime').textContent = new Date().toLocaleTimeString('zh-CN');
}

// 清除图片
function clearImage() {
    const img = document.getElementById('previewImage');
    const previewBox = document.getElementById('previewBox');
    const placeholder = previewBox.querySelector('.placeholder');
    const resultsContent = document.getElementById('resultsContent');

    img.src = '';
    img.style.display = 'none';

    if (placeholder) {
        placeholder.style.display = 'flex';
    }

    resultsContent.innerHTML = `
        <div class="no-results">
            <i class="fas fa-search"></i>
            <p>识别结果将显示在这里</p>
        </div>
    `;

    // 禁用按钮
    document.getElementById('detectBtn').disabled = true;
    document.getElementById('exportBtn').disabled = true;
    document.getElementById('shareBtn').disabled = true;

    showMessage('图片已清除', 'info');
}

// 清除历史记录
function clearHistory() {
    if (detectionHistory.length === 0) {
        showMessage('没有历史记录可清除', 'info');
        return;
    }

    if (confirm('确定要清除所有历史记录吗？')) {
        detectionHistory = [];
        saveHistoryToLocalStorage();
        updateHistoryDisplay();
        showMessage('历史记录已清除', 'success');
    }
}

// 导出结果
function exportResults() {
    const topResultElement = document.getElementById('topAnimalName');
    const confidenceElement = document.getElementById('topConfidenceText');

    if (!topResultElement || !confidenceElement) {
        showMessage('没有可导出的结果', 'warning');
        return;
    }

    const results = {
        studentInfo: {
            id: STUDENT_CONFIG.student.id,
            name: STUDENT_CONFIG.student.name,
            college: STUDENT_CONFIG.student.college
        },
        detection: {
            animal: topResultElement.textContent.split(' (')[0],
            confidence: confidenceElement.textContent,
            timestamp: new Date().toLocaleString('zh-CN'),
            model: STUDENT_CONFIG.detection.model
        },
        exportTime: new Date().toISOString()
    };

    const dataStr = JSON.stringify(results, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });

    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `animal-detection-${new Date().getTime()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showMessage('识别结果已导出', 'success');
}

// 分享结果
async function shareResults() {
    const topResultElement = document.getElementById('topAnimalName');
    const confidenceElement = document.getElementById('topConfidenceText');

    if (!topResultElement || !confidenceElement) {
        showMessage('没有可分享的结果', 'warning');
        return;
    }

    const shareText = `🎯 动物识别结果
🦁 动物：${topResultElement.textContent}
📊 置信度：${confidenceElement.textContent}
👤 识别者：${STUDENT_CONFIG.student.name} (${STUDENT_CONFIG.student.id})
📅 时间：${new Date().toLocaleString('zh-CN')}

使用动物识别系统检测，基于TensorFlow.js和MobileNet模型`;

    try {
        if (navigator.share) {
            await navigator.share({
                title: '动物识别结果',
                text: shareText
            });
        } else {
            // 复制到剪贴板
            await navigator.clipboard.writeText(shareText);
            showMessage('结果已复制到剪贴板', 'success');
        }
    } catch (error) {
        console.error('分享失败:', error);
        showMessage('分享失败: ' + error.message, 'error');
    }
}

// 保存历史到本地存储
function saveHistoryToLocalStorage() {
    try {
        localStorage.setItem('animalDetectionHistory', JSON.stringify(detectionHistory));
    } catch (error) {
        console.error('保存历史记录失败:', error);
    }
}

// 从本地存储加载历史
function loadHistoryFromLocalStorage() {
    try {
        const savedHistory = localStorage.getItem('animalDetectionHistory');
        if (savedHistory) {
            detectionHistory = JSON.parse(savedHistory);
            updateHistoryDisplay();
        }
    } catch (error) {
        console.error('加载历史记录失败:', error);
    }
}

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', async function() {
    // 加载历史记录
    loadHistoryFromLocalStorage();

    // 初始化模型
    await initializeModel();

    // 设置拖放上传
    setupDragAndDrop();

    // 更新检测计数
    const savedCount = localStorage.getItem('detectionCount');
    if (savedCount) {
        detectionCount = parseInt(savedCount);
        document.getElementById('detectionCount').textContent = detectionCount;
    }
});

// 设置拖放上传
function setupDragAndDrop() {
    const dropZone = document.getElementById('dropZone');

    dropZone.addEventListener('dragover', function(e) {
        e.preventDefault();
        e.stopPropagation();
        this.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', function(e) {
        e.preventDefault();
        e.stopPropagation();
        this.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', function(e) {
        e.preventDefault();
        e.stopPropagation();
        this.classList.remove('dragover');

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            const file = files[0];
            if (file.type.match('image.*')) {
                // 创建FileList对象模拟文件输入
                const dataTransfer = new DataTransfer();
                dataTransfer.items.add(file);

                const input = document.getElementById('imageInput');
                input.files = dataTransfer.files;

                // 触发change事件
                const event = new Event('change', { bubbles: true });
                input.dispatchEvent(event);
            } else {
                showMessage('请拖放图片文件', 'error');
            }
        }
    });
}

// 导出全局函数
window.handleImageUpload = handleImageUpload;
window.startCamera = startCamera;
window.stopCamera = stopCamera;
window.captureFromCamera = captureFromCamera;
window.startDetection = startDetection;
window.clearImage = clearImage;
window.clearHistory = clearHistory;
window.exportResults = exportResults;
window.shareResults = shareResults;