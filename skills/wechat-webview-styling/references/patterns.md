# WeChat Standard WebView Styling Patterns

Copy-paste reference snippets for [SKILL.md](../SKILL.md).

## 1. Global Reset (`app.wxss`) for `"style": "v2"`

```css
page,
view,
text,
scroll-view,
swiper,
input,
textarea,
button,
image,
navigator,
label,
picker,
slider,
canvas {
  box-sizing: border-box;
}

button,
button:not([size='mini']) {
  width: auto;
  min-width: 0;
  margin: 0;
  padding: 0;
  line-height: 1.25;
  font-size: inherit;
  font-weight: inherit;
  background: transparent;
  color: inherit;
  border-radius: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

button::after {
  border: none;
}

.btn-full,
button.btn-full,
button:not([size='mini']).btn-full {
  width: 100%;
}
```

## 2. Custom Component Boilerplate (Including `custom-tab-bar`)

```js
// components/<name>/index.js
Component({
  options: {
    styleIsolation: 'apply-shared'
  }
});
```

```css
/* components/<name>/index.wxss */
:host {
  display: block;
  width: 100%; /* or flex-shrink: 0 for fixed-size inline widgets */
  box-sizing: border-box;
}

view,
text,
scroll-view,
image,
canvas {
  box-sizing: border-box;
}
```

## 3. Capsule-Locked `safeArea.js` + `nav-bar`

```js
// utils/safeArea.js
const statusBarHeight = Number(windowInfo.statusBarHeight) || 20;
const capsuleTop = Math.max(statusBarHeight, Number(menuButton.top) || statusBarHeight + 4);
const capsuleHeight = Math.max(28, Number(menuButton.height) || 32);
const gapTop = Math.max(4, capsuleTop - statusBarHeight);
const navBottomGap = Math.max(8, gapTop);
const navTotalHeight = capsuleTop + capsuleHeight + navBottomGap;
const capsuleRightClearance = Math.max(96, Math.ceil(windowWidth - menuButton.left + 8));
```

```xml
<!-- components/nav-bar/index.wxml -->
<view class="nav-shell {{theme === 'dark' ? 'theme-dark' : ''}}" style="height: {{navTotalHeight}}px;">
  <view
    class="nav-fixed"
    style="padding-top: {{capsuleTop}}px; padding-bottom: {{navBottomGap}}px; height: {{navTotalHeight}}px; padding-right: {{capsuleRightClearance}}px;"
  >
    <view class="nav-inner" style="height: {{capsuleHeight}}px;">
      <!-- Back button, segmented control, title all align dead-center with native capsule -->
    </view>
  </view>
</view>
```

## 4. Geometric CSS Chevron (Replaces Uneven `›` / `⌄` Glyphs)

```css
.css-chevron {
  width: 14rpx;
  height: 14rpx;
  border-right: 3.5rpx solid var(--text-tertiary);
  border-bottom: 3.5rpx solid var(--text-tertiary);
  transform: rotate(-45deg);
  transition: transform 180ms ease;
  flex-shrink: 0;
  margin-right: 4rpx;
}

.css-chevron.down {
  transform: rotate(45deg);
  margin-top: -6rpx;
}

.css-chevron.up {
  transform: rotate(-135deg);
  margin-top: 6rpx;
}
```

## 5. Single-Line `<text>` & `white-space: pre-wrap`

```xml
<!-- GOOD: single-line <text> -->
<text class="badge badge-ok">{{passed ? '已过线' : '未过线'}}</text>

<!-- GOOD: single-line pre-wrap code block -->
<view wx:if="{{code}}" class="code-block" user-select="true">{{code}}</view>
```

## 6. Glass Surface Fallback (Standard WebView)

```css
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .lg-surface,
  .lg-prominent {
    background: #FFFFFF;
    border-color: rgba(17, 17, 20, 0.14);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  .theme-dark .lg-surface,
  .theme-dark .lg-prominent {
    background: #1C1C1E;
    border-color: rgba(255, 255, 255, 0.18);
  }
}
```
