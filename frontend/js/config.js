/**
 * 配置文件 - 请在此修改您的个人信息
 */

// 学生信息配置
const STUDENT_CONFIG = {
    // 修改以下信息为您的个人信息
    student: {
        id: "423830202",          // 您的学号
        name: "郑婉茹",            // 您的姓名
        college: "人工智能学院"  // 您的学院
    },

    // 系统配置
    system: {
        version: "1.0.0",
        lastUpdate: "2026-03-31",
        author: "您的姓名"
    },

    // 动物识别配置
    detection: {
        model: "MobileNet",        // 使用的模型
        version: "v2",             // 模型版本
        topK: 5,                   // 显示前5个结果
        confidenceThreshold: 0.1   // 置信度阈值
    },

    // 功能配置
    features: {
        cameraEnabled: true,       // 启用摄像头
        saveHistory: true,         // 保存识别历史
        autoSave: true,            // 自动保存配置
        soundEffects: true         // 音效
    }
};

// 导出配置
if (typeof module !== 'undefined' && module.exports) {
    module.exports = STUDENT_CONFIG;
}

// 初始化学生信息显示
function initializeStudentInfo() {
    // 更新页面上的学号姓名显示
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

    // 更新日期显示
    const currentDate = new Date().toLocaleDateString('zh-CN');
    const dateElement = document.getElementById('currentDate');
    if (dateElement) {
        dateElement.textContent = currentDate;
    }
}

// 保存配置到本地存储
function saveConfigToLocalStorage() {
    try {
        localStorage.setItem('animalRecognitionConfig', JSON.stringify(STUDENT_CONFIG));
        console.log('配置已保存到本地存储');
        return true;
    } catch (error) {
        console.error('保存配置失败:', error);
        return false;
    }
}

// 从本地存储加载配置
function loadConfigFromLocalStorage() {
    try {
        const savedConfig = localStorage.getItem('animalRecognitionConfig');
        if (savedConfig) {
            const userConfig = JSON.parse(savedConfig);
            // 合并配置（用户配置覆盖默认配置）
            Object.assign(STUDENT_CONFIG, userConfig);
            console.log('从本地存储加载配置成功');
        }
    } catch (error) {
        console.error('加载配置失败:', error);
    }
}

// 导出配置
function exportConfig() {
    const configData = {
        ...STUDENT_CONFIG,
        exportTime: new Date().toISOString(),
        exportType: 'animal-recognition-config'
    };

    const dataStr = JSON.stringify(configData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });

    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `animal-recognition-config-${new Date().getTime()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showMessage('配置已导出为JSON文件', 'success');
}

// 导入配置
function importConfig(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedConfig = JSON.parse(e.target.result);
            Object.assign(STUDENT_CONFIG, importedConfig);
            saveConfigToLocalStorage();
            initializeStudentInfo();
            showMessage('配置导入成功', 'success');
        } catch (error) {
            showMessage('配置文件格式错误', 'error');
        }
    };
    reader.readAsText(file);
}

// 显示消息
function showMessage(message, type = 'info') {
    // 创建消息元素
    const messageEl = document.createElement('div');
    messageEl.className = 'message';
    messageEl.innerHTML = `
        <i class="fas fa-${getMessageIcon(type)}"></i>
        <span>${message}</span>
    `;

    // 添加样式
    messageEl.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: ${getMessageColor(type).text};
        background: ${getMessageColor(type).bg};
        border: 1px solid ${getMessageColor(type).border};
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 9999;
        animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(messageEl);

    // 3秒后移除
    setTimeout(() => {
        messageEl.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (messageEl.parentNode) {
                document.body.removeChild(messageEl);
            }
        }, 300);
    }, 3000);
}

// 获取消息图标
function getMessageIcon(type) {
    const icons = {
        info: 'info-circle',
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle'
    };
    return icons[type] || 'info-circle';
}

// 获取消息颜色
function getMessageColor(type) {
    const colors = {
        info: { bg: '#e6fffa', border: '#81e6d9', text: '#234e52' },
        success: { bg: '#c6f6d5', border: '#9ae6b4', text: '#22543d' },
        error: { bg: '#fed7d7', border: '#fc8181', text: '#742a2a' },
        warning: { bg: '#feebc8', border: '#fbd38d', text: '#744210' }
    };
    return colors[type] || colors.info;
}

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', function() {
    // 加载配置
    loadConfigFromLocalStorage();

    // 初始化显示
    initializeStudentInfo();

    // 添加CSS动画
    const style = document.createElement('style');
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
});

// 导出全局函数
window.initializeStudentInfo = initializeStudentInfo;
window.exportConfig = exportConfig;
window.importConfig = importConfig;
window.showMessage = showMessage;