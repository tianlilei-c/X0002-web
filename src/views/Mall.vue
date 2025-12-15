<template>
  <div class="mall">
    <div class="page-header">
      <h2 class="section-title">商城</h2>
      <p class="section-description">精选智能设备，打造完美智能生活</p>
      <div class="header-actions">
        <div class="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="11" cy="11" r="8"/>
            <path d="M21 21l-4.35-4.35"/>
          </svg>
          <input 
            v-model="searchQuery" 
            type="text" 
            placeholder="搜索商品..."
            class="search-input"
          />
        </div>
        <button class="btn btn-outline cart-btn" @click="showCart = true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="9" cy="21" r="1"/>
            <circle cx="20" cy="21" r="1"/>
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
          </svg>
          购物车 ({{ cartItems.length }})
        </button>
      </div>
    </div>

    <!-- 正在开发中提示 -->
    <section class="card under-construction-card">
      <h3>正在开发中</h3>
      <p class="section-description">商城模块正在开发中，敬请期待</p>
    </section>

    <!-- 轮播横幅 -->
    <div class="banner-carousel">
      <div class="banner-slide" :style="{ backgroundImage: `url(${currentBanner.image})` }">
        <div class="banner-content">
          <h3 class="banner-title">{{ currentBanner.title }}</h3>
          <p class="banner-description">{{ currentBanner.description }}</p>
          <button class="btn btn-primary banner-btn">立即购买</button>
        </div>
      </div>
      <div class="banner-indicators">
        <button 
          v-for="(banner, index) in banners" 
          :key="index"
          class="indicator"
          :class="{ active: currentBannerIndex === index }"
          @click="currentBannerIndex = index"
        ></button>
      </div>
    </div>

    <!-- 分类导航 -->
    <div class="category-nav">
      <button 
        v-for="category in categories" 
        :key="category.id"
        class="category-btn"
        :class="{ active: activeCategory === category.id }"
        @click="activeCategory = category.id"
      >
        <span class="category-icon">{{ category.icon }}</span>
        <span>{{ category.name }}</span>
      </button>
    </div>

    <!-- 商品筛选 -->
    <div class="filter-bar">
      <div class="filter-group">
        <label>价格范围</label>
        <select v-model="priceRange" class="form-input">
          <option value="">全部价格</option>
          <option value="0-100">¥0 - ¥100</option>
          <option value="100-500">¥100 - ¥500</option>
          <option value="500-1000">¥500 - ¥1000</option>
          <option value="1000+">¥1000+</option>
        </select>
      </div>
      
      <div class="filter-group">
        <label>排序方式</label>
        <select v-model="sortBy" class="form-input">
          <option value="default">默认排序</option>
          <option value="price-asc">价格从低到高</option>
          <option value="price-desc">价格从高到低</option>
          <option value="sales">销量优先</option>
          <option value="rating">评分优先</option>
        </select>
      </div>
    </div>

    <!-- 商品网格 -->
    <div class="products-grid">
      <div 
        v-for="product in filteredProducts" 
        :key="product.id"
        class="product-card"
        @click="viewProduct(product)"
      >
        <div class="product-image">
          <img :src="product.image" :alt="product.name" />
          <div class="product-badges">
            <span v-if="product.isNew" class="badge new">新品</span>
            <span v-if="product.isHot" class="badge hot">热销</span>
            <span v-if="product.discount" class="badge discount">{{ product.discount }}折</span>
          </div>
          <div class="product-actions">
            <button 
              class="action-btn wishlist"
              :class="{ active: product.inWishlist }"
              @click.stop="toggleWishlist(product)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </button>
            <button class="action-btn quick-view" @click.stop="quickView(product)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </button>
          </div>
        </div>
        
        <div class="product-info">
          <h3 class="product-name">{{ product.name }}</h3>
          <p class="product-description">{{ product.description }}</p>
          
          <div class="product-rating">
            <div class="stars">
              <span v-for="i in 5" :key="i" class="star" :class="{ filled: i <= product.rating }">★</span>
            </div>
            <span class="rating-text">{{ product.rating }} ({{ product.reviews }})</span>
          </div>
          
          <div class="product-price">
            <span class="current-price">¥{{ product.price }}</span>
            <span v-if="product.originalPrice" class="original-price">¥{{ product.originalPrice }}</span>
          </div>
          
          <div class="product-sales">已售 {{ product.sales }}</div>
          
          <button class="btn btn-primary add-to-cart" @click.stop="addToCart(product)">
            加入购物车
          </button>
        </div>
      </div>
    </div>

    <!-- 购物车侧边栏 -->
    <div v-if="showCart" class="cart-overlay" @click="showCart = false">
      <div class="cart-sidebar" @click.stop>
        <div class="cart-header">
          <h3>购物车</h3>
          <button class="close-btn" @click="showCart = false">×</button>
        </div>
        
        <div class="cart-content">
          <div v-if="cartItems.length === 0" class="empty-cart">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="9" cy="21" r="1"/>
              <circle cx="20" cy="21" r="1"/>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
            </svg>
            <p>购物车是空的</p>
          </div>
          
          <div v-else class="cart-items">
            <div 
              v-for="item in cartItems" 
              :key="item.id"
              class="cart-item"
            >
              <img :src="item.image" :alt="item.name" class="item-image" />
              <div class="item-info">
                <h4 class="item-name">{{ item.name }}</h4>
                <p class="item-price">¥{{ item.price }}</p>
                <div class="quantity-controls">
                  <button @click="updateQuantity(item, -1)">-</button>
                  <span>{{ item.quantity }}</span>
                  <button @click="updateQuantity(item, 1)">+</button>
                </div>
              </div>
              <button class="remove-btn" @click="removeFromCart(item)">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <polyline points="3,6 5,6 21,6"/>
                  <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
        
        <div v-if="cartItems.length > 0" class="cart-footer">
          <div class="cart-total">
            <span>总计: ¥{{ cartTotal }}</span>
          </div>
          <button class="btn btn-primary checkout-btn" @click="checkout">
            去结算
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

const searchQuery = ref('')
const activeCategory = ref('all')
const priceRange = ref('')
const sortBy = ref('default')
const showCart = ref(false)
const currentBannerIndex = ref(0)

const banners = ref([
  {
    title: '智能家居新品上市',
    description: '全新一代智能设备，让生活更便捷',
    image: 'https://picsum.photos/1200/400?random=1'
  },
  {
    title: '限时特惠活动',
    description: '精选商品5折起，机会难得',
    image: 'https://picsum.photos/1200/400?random=2'
  },
  {
    title: '会员专享福利',
    description: '成为会员享受更多优惠',
    image: 'https://picsum.photos/1200/400?random=3'
  }
])

const categories = ref([
  { id: 'all', name: '全部', icon: '📋' },
  { id: 'sensors', name: '传感器', icon: '🔍' },
  { id: 'cameras', name: '摄像头', icon: '📷' },
  { id: 'controllers', name: '控制器', icon: '🎮' },
  { id: 'gateways', name: '网关', icon: '🌐' }
])

const products = ref([
  {
    id: 1,
    name: '智能温湿度传感器',
    description: '实时监测环境温湿度，精准度高',
    price: 89,
    originalPrice: 129,
    image: 'https://picsum.photos/300/300?random=10',
    category: 'sensors',
    rating: 4.8,
    reviews: 156,
    sales: 1234,
    isNew: true,
    isHot: false,
    discount: 7,
    inWishlist: false
  },
  {
    id: 2,
    name: '4K智能摄像头',
    description: '超清画质，夜视功能，移动侦测',
    price: 299,
    originalPrice: 399,
    image: 'https://picsum.photos/300/300?random=11',
    category: 'cameras',
    rating: 4.9,
    reviews: 89,
    sales: 567,
    isNew: false,
    isHot: true,
    discount: 7.5,
    inWishlist: false
  },
  {
    id: 3,
    name: '智能开关控制器',
    description: '远程控制，定时开关，节能环保',
    price: 45,
    originalPrice: null,
    image: 'https://picsum.photos/300/300?random=12',
    category: 'controllers',
    rating: 4.6,
    reviews: 234,
    sales: 2345,
    isNew: false,
    isHot: true,
    discount: null,
    inWishlist: false
  }
])

const cartItems = ref([])

const currentBanner = computed(() => banners.value[currentBannerIndex.value])

const filteredProducts = computed(() => {
  let filtered = products.value

  if (activeCategory.value !== 'all') {
    filtered = filtered.filter(product => product.category === activeCategory.value)
  }

  if (searchQuery.value) {
    filtered = filtered.filter(product => 
      product.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      product.description.toLowerCase().includes(searchQuery.value.toLowerCase())
    )
  }

  if (priceRange.value) {
    const [min, max] = priceRange.value.split('-').map(p => p.replace('+', ''))
    filtered = filtered.filter(product => {
      if (max) {
        return product.price >= parseInt(min) && product.price <= parseInt(max)
      } else {
        return product.price >= parseInt(min)
      }
    })
  }

  switch (sortBy.value) {
    case 'price-asc':
      filtered.sort((a, b) => a.price - b.price)
      break
    case 'price-desc':
      filtered.sort((a, b) => b.price - a.price)
      break
    case 'sales':
      filtered.sort((a, b) => b.sales - a.sales)
      break
    case 'rating':
      filtered.sort((a, b) => b.rating - a.rating)
      break
  }

  return filtered
})

const cartTotal = computed(() => {
  return cartItems.value.reduce((total, item) => total + item.price * item.quantity, 0)
})

let bannerInterval = null

const startBannerRotation = () => {
  bannerInterval = setInterval(() => {
    currentBannerIndex.value = (currentBannerIndex.value + 1) % banners.value.length
  }, 5000)
}

const stopBannerRotation = () => {
  if (bannerInterval) {
    clearInterval(bannerInterval)
    bannerInterval = null
  }
}

const viewProduct = (product) => {
  console.log('查看商品:', product)
}

const toggleWishlist = (product) => {
  product.inWishlist = !product.inWishlist
  console.log('收藏状态:', product.inWishlist)
}

const quickView = (product) => {
  console.log('快速查看:', product)
}

const addToCart = (product) => {
  const existingItem = cartItems.value.find(item => item.id === product.id)
  
  if (existingItem) {
    existingItem.quantity++
  } else {
    cartItems.value.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: 1
    })
  }
  
  console.log('添加到购物车:', product.name)
}

const updateQuantity = (item, change) => {
  item.quantity += change
  if (item.quantity <= 0) {
    removeFromCart(item)
  }
}

const removeFromCart = (item) => {
  const index = cartItems.value.findIndex(cartItem => cartItem.id === item.id)
  if (index > -1) {
    cartItems.value.splice(index, 1)
  }
}

const checkout = () => {
  console.log('去结算，商品:', cartItems.value)
  console.log('总金额:', cartTotal.value)
}

onMounted(() => {
  startBannerRotation()
})

onUnmounted(() => {
  stopBannerRotation()
})
</script>

<style scoped>
.mall {
  max-width: 1200px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 32px;
}

.section-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.section-description {
  font-size: 16px;
  color: var(--text-secondary);
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.search-box svg {
  position: absolute;
  left: 12px;
  color: var(--text-secondary);
  z-index: 1;
}

.search-input {
  padding: 10px 12px 10px 40px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 24px;
  background: var(--gradient-card);
  color: var(--text-primary);
  font-size: 14px;
  width: 250px;
  backdrop-filter: blur(20px);
}

.cart-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  font-size: 14px;
}

.banner-carousel {
  position: relative;
  height: 300px;
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 32px;
}

.banner-slide {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.banner-slide::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(45deg, rgba(255, 105, 180, 0.3), rgba(135, 206, 250, 0.3));
}

.banner-content {
  text-align: center;
  color: white;
  z-index: 1;
}

.banner-title {
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 12px;
}

.banner-description {
  font-size: 18px;
  margin-bottom: 24px;
}

.banner-indicators {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
}

.indicator {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  transition: all 0.3s ease;
}

.indicator.active {
  background: white;
}

.category-nav {
  display: flex;
  gap: 16px;
  margin-bottom: 32px;
  overflow-x: auto;
  padding-bottom: 8px;
}

.category-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 24px;
  background: var(--gradient-card);
  color: var(--text-primary);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  white-space: nowrap;
  backdrop-filter: blur(20px);
}

.category-btn:hover,
.category-btn.active {
  background: var(--gradient-primary);
  border-color: var(--primary);
  transform: translateY(-2px);
}

.category-icon {
  font-size: 16px;
}

.filter-bar {
  display: flex;
  gap: 24px;
  margin-bottom: 32px;
  align-items: center;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.filter-group label {
  font-size: 14px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.form-input {
  padding: 8px 12px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  background: var(--gradient-card);
  color: var(--text-primary);
  font-size: 14px;
  backdrop-filter: blur(20px);
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.product-card {
  background: var(--gradient-card);
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.product-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
}

.product-image {
  position: relative;
  height: 200px;
  overflow: hidden;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.product-card:hover .product-image img {
  transform: scale(1.1);
}

.product-badges {
  position: absolute;
  top: 12px;
  left: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  color: white;
}

.badge.new {
  background: var(--gradient-primary);
}

.badge.hot {
  background: linear-gradient(45deg, #ff6b6b, #ff8e8e);
}

.badge.discount {
  background: linear-gradient(45deg, #4ecdc4, #44a08d);
}

.product-actions {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.product-card:hover .product-actions {
  opacity: 1;
}

.action-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.9);
  color: var(--text-primary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.action-btn:hover {
  background: white;
  transform: scale(1.1);
}

.action-btn.active {
  background: var(--gradient-primary);
  color: white;
}

.product-info {
  padding: 20px;
}

.product-name {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.product-description {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 12px;
  line-height: 1.4;
}

.product-rating {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.stars {
  display: flex;
  gap: 2px;
}

.star {
  color: #ddd;
  font-size: 14px;
}

.star.filled {
  color: #ffd700;
}

.rating-text {
  font-size: 12px;
  color: var(--text-secondary);
}

.product-price {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.current-price {
  font-size: 20px;
  font-weight: 700;
  color: var(--primary);
}

.original-price {
  font-size: 14px;
  color: var(--text-secondary);
  text-decoration: line-through;
}

.product-sales {
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 16px;
}

.add-to-cart {
  width: 100%;
  padding: 10px;
  font-size: 14px;
}

.cart-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
}

.cart-sidebar {
  width: 400px;
  height: 100%;
  background: var(--gradient-card);
  backdrop-filter: blur(20px);
  display: flex;
  flex-direction: column;
}

.cart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.cart-header h3 {
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}

.close-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cart-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.empty-cart {
  text-align: center;
  color: var(--text-secondary);
  padding: 40px 20px;
}

.empty-cart svg {
  margin-bottom: 16px;
  opacity: 0.5;
}

.cart-items {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.cart-item {
  display: flex;
  gap: 12px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
}

.item-image {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  object-fit: cover;
}

.item-info {
  flex: 1;
}

.item-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.item-price {
  font-size: 16px;
  font-weight: 700;
  color: var(--primary);
  margin-bottom: 8px;
}

.quantity-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.quantity-controls button {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
  font-size: 14px;
  cursor: pointer;
}

.remove-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 0, 0, 0.1);
  color: #ff6b6b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cart-footer {
  padding: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.cart-total {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 16px;
  text-align: center;
}

.checkout-btn {
  width: 100%;
  padding: 12px;
  font-size: 16px;
}

.btn {
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.3s ease;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn-primary {
  background: var(--gradient-primary);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(255, 105, 180, 0.3);
}

.btn-outline {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: var(--text-primary);
}

.btn-outline:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: var(--primary);
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    gap: 16px;
  }

  .header-actions {
    width: 100%;
    justify-content: space-between;
  }

  .search-input {
    width: 200px;
  }

  .category-nav {
    gap: 8px;
  }

  .filter-bar {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .products-grid {
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 16px;
  }

  .cart-sidebar {
    width: 100%;
  }
}
</style>

<style scoped>
/* 仅展示“正在开发中”卡片，隐藏其他内容 */
.mall > :not(.page-header):not(.under-construction-card) {
  display: none !important;
}

.under-construction-card {
  margin-top: 16px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}
</style>