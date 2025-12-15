<template>
  <div class="community">
    <div class="page-header">
      <h2 class="section-title">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display: inline-block; vertical-align: middle; margin-right: 8px;">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="12" y1="18" x2="12" y2="12"/>
          <line x1="9" y1="15" x2="15" y2="15"/>
        </svg>
        更新日志
      </h2>
      <p class="section-description">查看平台每次更新的功能和改进</p>
    </div>

    <!-- 更新日志列表 -->
    <div class="changelogs-container">
      <div 
        v-for="log in changelogs" 
        :key="log.id"
        class="changelog-card card"
        @click="showChangelogDetail(log)"
      >
        <div class="changelog-header">
          <div class="version-info">
            <span class="version-badge" :class="log.type">{{ log.version }}</span>
            <span class="changelog-date">{{ formatDate(log.date) }}</span>
          </div>
          <h3 class="changelog-title">{{ log.title }}</h3>
        </div>
        
        <div class="changelog-preview">
          <p class="feature-count">{{ log.features.length }} 项更新</p>
          <p class="click-hint">点击查看详情 →</p>
        </div>
      </div>
    </div>

    <!-- 更新日志详情弹窗 -->
    <div v-if="selectedLog" class="modal-overlay" @click="selectedLog = null">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <div class="version-info">
            <span class="version-badge" :class="selectedLog.type">{{ selectedLog.version }}</span>
            <span class="changelog-date">{{ formatDate(selectedLog.date) }}</span>
          </div>
          <h3 class="modal-title">{{ selectedLog.title }}</h3>
          <button class="close-btn" @click="selectedLog = null">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        
        <div class="modal-body">
          <h4 class="features-title">更新内容</h4>
          <ul class="changelog-features">
            <li v-for="(feature, index) in selectedLog.features" :key="index">
              {{ feature }}
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

// 选中的更新日志
const selectedLog = ref<any>(null)

// 更新日志数据
const changelogs = ref([
  {
    id: 1,
    version: 'v1.2.0',
    type: 'major', // major/minor/patch
    title: '重大更新：全新设计风格',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    features: [
      '🎨 统一紫粉渐变主题色',
      '💬 优化聊天界面交互',
      '📱 改进移动端适配',
      '🔧 修复已知问题'
    ]
  },
  {
    id: 2,
    version: 'v1.1.5',
    type: 'minor',
    title: '功能优化与体验提升',
    date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    features: [
      '✨ 新增语音输入功能',
      '🎭 Live2D 模型优化',
      '⚡ 性能优化提升',
      '🐛 修复登录问题'
    ]
  },
  {
    id: 3,
    version: 'v1.1.0',
    type: 'minor',
    title: 'Agent 中心上线',
    date: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
    features: [
      '🤖 Agent 管理功能',
      '💼 Agent 市场上线',
      '🎯 自定义 Agent 创建',
      '📊 Agent 数据统计'
    ]
  }
])

// 显示更新日志详情
const showChangelogDetail = (log: any) => {
  selectedLog.value = log
}

// 格式化日期
const formatDate = (date: Date) => {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  
  if (days === 0) return '今天'
  if (days === 1) return '昨天'
  if (days < 7) return `${days}天前`
  if (days < 30) return `${Math.floor(days / 7)}周前`
  if (days < 365) return `${Math.floor(days / 30)}个月前`
  return date.toLocaleDateString('zh-CN')
}
</script>

<style scoped>
.community {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
  min-height: 100vh;
  overflow-y: auto;
}

.page-header {
  margin-bottom: 32px;
}

.section-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 8px;
  display: flex;
  align-items: center;
}

.section-description {
  font-size: 15px;
  color: var(--text-secondary);
  margin: 0;
}

.changelogs-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.changelog-card {
  padding: 24px;
  transition: all 0.3s ease;
  border: 1px solid rgba(186, 143, 255, 0.1);
  cursor: pointer;
}

.changelog-card:hover {
  border-color: rgba(186, 143, 255, 0.3);
  box-shadow: 0 4px 12px rgba(186, 143, 255, 0.1);
  transform: translateY(-2px);
}

.changelog-header {
  margin-bottom: 16px;
}

.version-info {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.version-badge {
  display: inline-block;
  padding: 4px 12px;
  font-size: 13px;
  font-weight: 600;
  border-radius: 6px;
  color: white;
}

.version-badge.major {
  background: linear-gradient(135deg, #BA8FFF, #FF99CC);
}

.version-badge.minor {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
}

.version-badge.patch {
  background: linear-gradient(135deg, #10b981, #059669);
}

.changelog-date {
  font-size: 13px;
  color: var(--text-secondary);
}

.changelog-title {
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}

.changelog-preview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid rgba(186, 143, 255, 0.1);
}

.feature-count {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0;
}

.click-hint {
  font-size: 13px;
  color: #BA8FFF;
  margin: 0;
  font-weight: 500;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  background: linear-gradient(135deg, 
    rgba(255, 255, 255, 0.95) 0%, 
    rgba(255, 255, 255, 0.85) 100%
  );
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-radius: 16px;
  max-width: 600px;
  width: 100%;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 
    0 8px 32px rgba(31, 38, 135, 0.15),
    0 0 0 1px rgba(255, 255, 255, 0.18) inset;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.modal-header {
  padding: 24px;
  border-bottom: 1px solid rgba(186, 143, 255, 0.15);
  position: relative;
}

.modal-title {
  font-size: 22px;
  font-weight: 600;
  color: #2d3748;
  margin: 0;
}

.close-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(186, 143, 255, 0.2);
  cursor: pointer;
  color: #4a5568;
  padding: 4px;
  border-radius: 6px;
  transition: all 0.2s;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  background: rgba(186, 143, 255, 0.15);
  border-color: rgba(186, 143, 255, 0.4);
  color: #2d3748;
}

.modal-body {
  padding: 24px;
}

.features-title {
  font-size: 16px;
  font-weight: 600;
  color: #2d3748;
  margin: 0 0 16px 0;
}

.changelog-features {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.changelog-features li {
  font-size: 15px;
  color: #4a5568;
  padding-left: 24px;
  position: relative;
  line-height: 1.6;
}

.changelog-features li::before {
  content: '•';
  position: absolute;
  left: 8px;
  color: #BA8FFF;
  font-weight: bold;
  font-size: 18px;
}

@media (max-width: 768px) {
  .community {
    padding: 68px 12px 20px;
    overflow-y: auto;
    height: 100vh;
    -webkit-overflow-scrolling: touch;
  }

  .page-header {
    margin-bottom: 16px;
  }

  .section-title {
    font-size: 20px;
  }

  .section-description {
    font-size: 13px;
  }

  .changelogs-container {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }

  .changelog-card {
    padding: 12px;
  }

  .changelog-header {
    margin-bottom: 10px;
  }

  .version-info {
    gap: 6px;
    margin-bottom: 8px;
  }

  .version-badge {
    font-size: 11px;
    padding: 2px 8px;
  }

  .changelog-date {
    font-size: 11px;
  }

  .changelog-title {
    font-size: 15px;
    line-height: 1.4;
  }

  .changelog-preview {
    padding-top: 8px;
  }

  .feature-count {
    font-size: 12px;
  }

  .click-hint {
    font-size: 12px;
  }

  .modal-content {
    max-width: calc(100vw - 32px);
    max-height: 85vh;
  }

  .modal-header {
    padding: 20px;
  }

  .modal-title {
    font-size: 18px;
    padding-right: 30px;
  }

  .close-btn {
    top: 16px;
    right: 16px;
  }

  .modal-body {
    padding: 20px;
  }

  .features-title {
    font-size: 15px;
    margin-bottom: 12px;
  }
}
</style>
