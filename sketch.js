import * as THREE from 'three'; // 載入 Three.js 0.160 的 3D 功能。 //
const sceneElement = document.querySelector('#scene'); // 取得 3D 畫布的容器。 //
const scene = new THREE.Scene(); // 建立浮島公園場景。 //
const collisionShapes = []; // 保存樹木與建築的主角碰撞形狀。 //
const playerCollisionRadius = 0.28; // 設定主角碰撞膠囊在地面的近似半徑。 //
scene.background = new THREE.Color('#c9eef1'); // 設定與水面相近的天空底色。 //
scene.fog = new THREE.Fog('#c9eef1', 28, 62); // 用淡藍霧氣柔化場景遠景。 //
const camera = new THREE.OrthographicCamera(-12, 12, 12, -12, 0.1, 100); // 建立不會產生透視變形的正交相機。 //
camera.position.set(15, 20, 17); // 從右上方斜俯視水上公園。 //
camera.lookAt(0, 0, 0); // 將視線對準場景中央。 //
const raycaster = new THREE.Raycaster(); // 建立滑鼠點擊地面的射線投射器。 //
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.98); // 建立與平台步行面同高的水平射線平面。 //
const cameraFollowOffset = new THREE.Vector3(); // 保存攝影機相對主角的斜俯視位置偏移。 //
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); // 建立平滑且不透明的 WebGL 畫布。 //
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 限制像素比例以平衡清晰度與效能。 //
renderer.shadowMap.enabled = true; // 啟用物件投射的柔和陰影。 //
renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 使用柔邊陰影演算法。 //
renderer.outputColorSpace = THREE.SRGBColorSpace; // 以標準 sRGB 色彩空間輸出。 //
renderer.toneMapping = THREE.ACESFilmicToneMapping; // 讓高光與陰影色彩更柔和。 //
renderer.toneMappingExposure = 1.08; // 稍微提高整體場景亮度。 //
sceneElement.appendChild(renderer.domElement); // 將 Three.js 畫布放進頁面場景容器。 //
const materials = { // 集中定義低多邊形場景的主要材質。 //
  water: new THREE.MeshStandardMaterial({ color: '#91d9df', roughness: 0.82 }), // 設定淡藍色霧面水面。 //
  deck: new THREE.MeshStandardMaterial({ color: '#d9e8d9', roughness: 0.9 }), // 設定淺綠灰色平台表面。 //
  bridge: new THREE.MeshStandardMaterial({ color: '#e8dcae', roughness: 0.84 }), // 設定淡木色橋面。 //
  rail: new THREE.MeshStandardMaterial({ color: '#efb83d', roughness: 0.52 }), // 設定醒目的黃色欄杆。 //
  trunk: new THREE.MeshStandardMaterial({ color: '#896345', roughness: 1 }), // 設定樹幹的暖棕色。 //
  leaf: new THREE.MeshStandardMaterial({ color: '#588c68', flatShading: true, roughness: 1 }), // 設定低多邊形深綠樹冠。 //
  leafLight: new THREE.MeshStandardMaterial({ color: '#86ad71', flatShading: true, roughness: 1 }), // 設定較亮的上層樹冠。 //
  bench: new THREE.MeshStandardMaterial({ color: '#b67d50', roughness: 0.86 }), // 設定長椅木板色。 //
  metal: new THREE.MeshStandardMaterial({ color: '#426d70', metalness: 0.28, roughness: 0.55 }), // 設定長椅與燈柱的金屬色。 //
  lamp: new THREE.MeshStandardMaterial({ color: '#fff3c9', emissive: '#e5c779', emissiveIntensity: 0.3 }), // 設定燈具淡暖黃色。 //
  stone: new THREE.MeshStandardMaterial({ color: '#f5f2df', roughness: 0.92 }) // 設定平台上的淺色裝飾石材。 //
}; // 結束材質定義。 //
const hazardTexture = createHazardTexture(); // 製作平台側面的黃黑斜紋貼圖。 //
const hazardMaterial = new THREE.MeshStandardMaterial({ map: hazardTexture, roughness: 0.8 }); // 建立可貼在平台側面的斜紋材質。 //
function createHazardTexture() { // 繪製可重複使用的黃黑安全斜紋。 //
  const canvas = document.createElement('canvas'); // 建立離屏畫布供材質貼圖使用。 //
  canvas.width = 128; // 設定貼圖的水平解析度。 //
  canvas.height = 64; // 設定貼圖的垂直解析度。 //
  const context = canvas.getContext('2d'); // 取得 2D 繪圖環境。 //
  context.fillStyle = '#efb83d'; // 選擇安全黃作為底色。 //
  context.fillRect(0, 0, canvas.width, canvas.height); // 填滿整張黃色貼圖。 //
  context.fillStyle = '#263d3d'; // 選擇深色作為斜紋。 //
  for (let offset = -64; offset < 160; offset += 32) { // 以固定間距繪製斜紋。 //
    context.beginPath(); // 開始繪製單一斜紋區塊。 //
    context.moveTo(offset, 0); // 設定斜紋左上方向的起點。 //
    context.lineTo(offset + 16, 0); // 設定斜紋上緣寬度。 //
    context.lineTo(offset + 80, 64); // 設定斜紋下緣位置。 //
    context.lineTo(offset + 64, 64); // 設定斜紋下緣寬度。 //
    context.closePath(); // 封閉斜紋多邊形。 //
    context.fill(); // 填滿目前的深色斜紋。 //
  } // 結束斜紋繪製迴圈。 //
  const texture = new THREE.CanvasTexture(canvas); // 將畫布轉成 Three.js 貼圖。 //
  texture.colorSpace = THREE.SRGBColorSpace; // 確保斜紋顏色明亮自然。 //
  texture.wrapS = THREE.RepeatWrapping; // 允許貼圖沿水平方向重複。 //
  texture.wrapT = THREE.RepeatWrapping; // 允許貼圖沿垂直方向重複。 //
  texture.repeat.set(3, 1); // 讓平台側面的斜紋密度適中。 //
  return texture; // 回傳斜紋貼圖供平台材質使用。 //
} // 結束斜紋貼圖函式。 //
function addBox(width, height, depth, material, x, y, z, castShadow = true) { // 建立並放置一個帶陰影的方塊。 //
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material); // 建立方塊幾何與指定材質。 //
  mesh.position.set(x, y, z); // 將方塊放到指定座標。 //
  mesh.castShadow = castShadow; // 讓方塊依設定投射陰影。 //
  mesh.receiveShadow = true; // 讓方塊表面接收其他物件的陰影。 //
  scene.add(mesh); // 將方塊加入場景。 //
  return mesh; // 回傳物件以便後續調整。 //
} // 結束方塊建立函式。 //
function addCylinder(radiusTop, radiusBottom, height, material, x, y, z, sides = 8) { // 建立低多邊形圓柱物件。 //
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, sides); // 以指定邊數建立圓柱幾何。 //
  const mesh = new THREE.Mesh(geometry, material); // 將幾何與材質組成網格。 //
  mesh.position.set(x, y, z); // 將圓柱放到指定位置。 //
  mesh.castShadow = true; // 讓圓柱投射陰影。 //
  mesh.receiveShadow = true; // 讓圓柱接收其他物件的陰影。 //
  scene.add(mesh); // 將圓柱加入場景。 //
  return mesh; // 回傳圓柱物件。 //
} // 結束圓柱建立函式。 //
function addSphere(radius, material, x, y, z, segments = 8) { // 建立低多邊形球體裝飾。 //
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, Math.max(4, segments - 2)), material); // 以較少面數建立球體。 //
  mesh.position.set(x, y, z); // 將球體放到指定位置。 //
  mesh.castShadow = true; // 讓球體投射陰影。 //
  scene.add(mesh); // 將球體加入場景。 //
  return mesh; // 回傳球體物件。 //
} // 結束球體建立函式。 //
function addPlayerGroundMarker(character) { // 在主角腳下建立淡綠半透明圓形標記。 //
  const marker = new THREE.Group(); // 建立隨主角位置與轉向同步的標記群組。 //
  const fillMaterial = new THREE.MeshBasicMaterial({ color: '#b8e4a6', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }); // 設定透明度百分之五十的淡綠圓面材質。 //
  const fill = new THREE.Mesh(new THREE.CircleGeometry(0.52, 48), fillMaterial); // 建立淡綠色圓形底面。 //
  fill.rotation.x = -Math.PI / 2; // 將底面放平在地面上。 //
  fill.position.y = 0.05; // 將圓面放在角色根節點底部略高於平台。 //
  fill.renderOrder = 1; // 讓透明圓面在地面上清楚呈現。 //
  marker.add(fill); // 將淡綠底面加入標記群組。 //
  const outlineMaterial = new THREE.MeshBasicMaterial({ color: '#3e8656', side: THREE.DoubleSide }); // 設定清楚可見的綠色外框材質。 //
  const outline = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.57, 48), outlineMaterial); // 建立綠色圓形外框。 //
  outline.rotation.x = -Math.PI / 2; // 將圓形外框平放在地面。 //
  outline.position.y = 0.061; // 稍微抬高外框避免與圓面重疊閃爍。 //
  outline.renderOrder = 2; // 讓綠色框線顯示在淡綠圓面上方。 //
  marker.add(outline); // 將綠色外框加入標記群組。 //
  character.group.add(marker); // 將完整圓形標記固定在主角腳下。 //
  character.groundMarker = marker; // 保存標記參照供診斷與後續調整。 //
} // 結束主角圓形地面標記函式。 //
function addTree(x, z, scale = 1) { // 用圓柱與多面球體組成低多邊形樹。 //
  const ground = 0.98; // 設定平台表面的樹木基準高度。 //
  addCylinder(0.13 * scale, 0.2 * scale, 1.15 * scale, materials.trunk, x, ground + 0.57 * scale, z, 7); // 放置略帶錐度的樹幹。 //
  addSphere(0.72 * scale, materials.leaf, x, ground + 1.35 * scale, z, 7); // 放置樹冠底層的深綠球體。 //
  const crown = addSphere(0.56 * scale, materials.leafLight, x + 0.09 * scale, ground + 1.84 * scale, z - 0.04 * scale, 7); // 放置錯位的淺綠樹冠。 //
  crown.rotation.y = 0.35; // 稍微旋轉樹冠以增加自然層次。 //
  addCircleCollider(x, z, 0.42 * scale); // 設定樹木周圍的圓形行走阻擋範圍。 //
} // 結束樹木組合函式。 //
function addBench(x, z, rotation = 0) { // 用方塊和圓柱組成公園長椅。 //
  const group = new THREE.Group(); // 建立方便旋轉長椅的群組。 //
  const wood = materials.bench; // 取用長椅木板材質。 //
  const metal = materials.metal; // 取用長椅支架材質。 //
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 0.38), wood); // 建立長椅座面。 //
  seat.position.y = 0.62; // 將座面抬至合適高度。 //
  seat.castShadow = true; // 讓座面投射陰影。 //
  group.add(seat); // 將座面加入長椅群組。 //
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 0.12), wood); // 建立長椅背板。 //
  back.position.set(0, 0.92, -0.15); // 將背板立在座面後方。 //
  back.rotation.x = -0.12; // 讓背板微微向後傾斜。 //
  back.castShadow = true; // 讓背板投射陰影。 //
  group.add(back); // 將背板加入長椅群組。 //
  for (const supportX of [-0.52, 0.52]) { // 在座椅兩端安裝金屬支架。 //
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.62, 6), metal); // 建立六角形金屬椅腳。 //
    leg.position.set(supportX, 0.34, 0); // 將椅腳放在座面下方。 //
    leg.castShadow = true; // 讓椅腳投射陰影。 //
    group.add(leg); // 將椅腳加入長椅群組。 //
  } // 結束椅腳安裝迴圈。 //
  group.position.set(x, 0.95, z); // 將長椅支腳放在平台表面。 //
  group.rotation.y = rotation; // 調整長椅朝向。 //
  scene.add(group); // 將完成的長椅加入場景。 //
} // 結束長椅組合函式。 //
function addLamp(x, z) { // 用圓柱與球體組成低多邊形路燈。 //
  addCylinder(0.055, 0.085, 1.86, materials.metal, x, 1.91, z, 7); // 建立深綠金屬燈柱。 //
  addCylinder(0.24, 0.29, 0.12, materials.rail, x, 2.78, z, 7); // 安裝黃色燈罩邊緣。 //
  const globe = addSphere(0.22, materials.lamp, x, 2.96, z, 8); // 安裝柔和淡黃色球形燈罩。 //
  globe.castShadow = false; // 避免小燈罩產生過重陰影。 //
} // 結束路燈組合函式。 //
const platformList = [ // 定義中央公園與周圍四座浮島的位置。 //
  { id: 'central', label: '中央噴泉公園', x: 0, z: 0, size: 10.4, type: 'central' }, // 設定面積最大的中央公園平台。 //
  { id: 'city', label: '現代城市', x: -12, z: 0, size: 8.2, type: 'city' }, // 在左側配置先進城市住宅平台。 //
  { id: 'rural', label: '鄉村樹屋', x: -9, z: 12, size: 8.2, type: 'rural' }, // 在左上方配置樹木環繞的鄉村平台。 //
  { id: 'east', label: '高樓街區', x: 12, z: 0, size: 8.2, type: 'highrise' }, // 在右側配置高樓大廈街區。 //
  { id: 'south', label: '超商攤販街', x: 9, z: -12, size: 8.2, type: 'commercial' } // 在右下方配置便利商店與攤販區。 //
]; // 結束平台資料設定。 //
function addCircleCollider(x, z, radius) { // 登記圓形樹幹或雕像的地面碰撞範圍。 //
  collisionShapes.push({ type: 'circle', x, z, radius }); // 保存圓形障礙中心與半徑。 //
} // 結束圓形碰撞登記函式。 //
function addBoxCollider(x, z, halfWidth, halfDepth, rotation = 0) { // 登記可旋轉建築的地面方框碰撞範圍。 //
  collisionShapes.push({ type: 'box', x, z, halfWidth, halfDepth, rotation }); // 保存建築中心、半尺寸與方向。 //
} // 結束方框碰撞登記函式。 //
function collidesWithObstacle(x, z) { // 測試主角位置是否與樹木或建築重疊。 //
  return collisionShapes.some((shape) => { // 逐一檢查場景已登記的障礙形狀。 //
    const offsetX = x - shape.x; // 計算主角相對障礙中心的水平距離。 //
    const offsetZ = z - shape.z; // 計算主角相對障礙中心的深度距離。 //
    if (shape.type === 'circle') return Math.hypot(offsetX, offsetZ) < shape.radius + playerCollisionRadius; // 使用半徑相加判定樹木或雕像碰撞。 //
    const localX = offsetX * Math.cos(shape.rotation) - offsetZ * Math.sin(shape.rotation); // 將座標轉入建築自身的水平方向。 //
    const localZ = offsetX * Math.sin(shape.rotation) + offsetZ * Math.cos(shape.rotation); // 將座標轉入建築自身的深度方向。 //
    return Math.abs(localX) < shape.halfWidth + playerCollisionRadius && Math.abs(localZ) < shape.halfDepth + playerCollisionRadius; // 以加上主角半徑後的方框判定建築碰撞。 //
  }); // 結束障礙碰撞掃描。 //
} // 結束障礙碰撞測試函式。 //
function canPlayerOccupy(x, z) { // 同時檢查主角座標是否在平台內且沒有撞到障礙。 //
  return isWalkable(x, z) && !collidesWithObstacle(x, z); // 只接受平台或橋面上的空曠位置。 //
} // 結束主角可行走位置判定。 //
function bridgeGates(bridge) { // 計算衛星平台、橋面與中央步道的三個導航接點。 //
  return { // 回傳中央入口、橋面中央與衛星入口位置。 //
    center: { x: bridge.directionX * (bridge.centerStart - 0.18), z: bridge.directionZ * (bridge.centerStart - 0.18) }, // 設定中央平台上的橋梁入口。 //
    middle: { x: bridge.centerX, z: bridge.centerZ }, // 設定橋梁中點導航座標。 //
    satellite: { x: bridge.directionX * (bridge.outerStart + 0.18), z: bridge.directionZ * (bridge.outerStart + 0.18) } // 設定衛星平台上的橋梁入口。 //
  }; // 結束橋梁接點資料。 //
} // 結束橋梁導航接點函式。 //
function findPlatformForPosition(x, z) { // 判定座標所在的平台或橋梁相鄰平台。 //
  const platform = platformList.find((item) => Math.abs(x - item.x) <= item.size / 2 + 0.35 && Math.abs(z - item.z) <= item.size / 2 + 0.35); // 優先判定角色所在平台。 //
  if (platform) return platform; // 位於平台內時直接回傳該平台。 //
  const bridge = bridgeList.find((item) => { // 角色在橋上時判定靠近哪個橋梁端點。 //
    const offsetX = x - item.centerX; // 計算座標相對橋中心的水平位移。 //
    const offsetZ = z - item.centerZ; // 計算座標相對橋中心的深度位移。 //
    const along = offsetX * item.directionX + offsetZ * item.directionZ; // 計算沿橋方向的距離。 //
    const across = -offsetX * item.directionZ + offsetZ * item.directionX; // 計算橫越橋面的距離。 //
    return Math.abs(along) <= item.bridgeLength / 2 + 0.2 && Math.abs(across) <= item.width / 2; // 篩選橋面範圍內的座標。 //
  }); // 結束橋梁定位搜尋。 //
  if (!bridge) return null; // 若座標不在平台或橋上就回傳空值。 //
  const offsetX = x - bridge.centerX; // 重新計算角色相對橋中心的水平位移。 //
  const offsetZ = z - bridge.centerZ; // 重新計算角色相對橋中心的深度位移。 //
  const along = offsetX * bridge.directionX + offsetZ * bridge.directionZ; // 計算角色偏向中央或衛星平台的方向。 //
  return along < 0 ? platformList[0] : bridge.platform; // 回傳距離角色較近的橋梁端平台。 //
} // 結束平台與橋梁歸屬判定。 //
function getCentralPerimeterPath(startGate, endGate) { // 沿噴泉外圍的方形步道連接兩個中央橋口。 //
  const corners = squareLoop(platformList[0], platformList[0].size / 2 - 1.45); // 建立避開噴泉與外牆的中央步道四角。 //
  const nearestIndex = (point) => corners.reduce((best, corner, index) => { // 搜尋最靠近橋口的步道角落。 //
    const distance = Math.hypot(corner.x - point.x, corner.z - point.z); // 計算目前角落與橋口的距離。 //
    return distance < best.distance ? { index, distance } : best; // 保留目前最近的步道角落。 //
  }, { index: 0, distance: Infinity }).index; // 回傳最近角落索引。 //
  const startIndex = nearestIndex(startGate); // 取得起點橋口最近的步道角落。 //
  const endIndex = nearestIndex(endGate); // 取得目的橋口最近的步道角落。 //
  const trace = (direction) => { // 依指定方向沿方形步道列出角落。 //
    const points = [corners[startIndex]]; // 以起點最近角落開始巡行。 //
    let index = startIndex; // 初始化目前走到的步道角落索引。 //
    while (index !== endIndex) { // 沿步道前進到目的地最近角落。 //
      index = (index + direction + corners.length) % corners.length; // 依順時針或逆時針選擇下一個角落。 //
      points.push(corners[index]); // 將目前角落加入導航路徑。 //
    } // 結束中央步道路徑追蹤。 //
    return points; // 回傳目前方向的角落序列。 //
  }; // 結束方形步道路徑追蹤函式。 //
  const score = (points) => points.reduce((total, point, index) => { // 計算其中一個方向的繞行距離。 //
    const previous = index === 0 ? startGate : points[index - 1]; // 取得目前路徑段的起始位置。 //
    return total + Math.hypot(point.x - previous.x, point.z - previous.z); // 累加目前路徑段長度。 //
  }, 0) + Math.hypot(endGate.x - points[points.length - 1].x, endGate.z - points[points.length - 1].z); // 加上最後角落到目的橋口的距離。 //
  const clockwise = trace(1); // 建立順時針步道方案。 //
  const counterClockwise = trace(-1); // 建立逆時針步道方案。 //
  return score(clockwise) <= score(counterClockwise) ? clockwise : counterClockwise; // 選擇距離較短的安全步道方案。 //
} // 結束中央公園繞行路徑函式。 //
function buildNavigationRoute(target) { // 建立從主角所在位置到目標島嶼的安全路徑。 //
  const position = playerWalker.character.group.position; // 取得主角目前的世界座標。 //
  const startPlatform = findPlatformForPosition(position.x, position.z); // 判定主角目前所在的平台。 //
  const targetPlatform = findPlatformForPosition(target.x, target.z); // 判定滑鼠目的地所在的平台。 //
  if (!startPlatform || !targetPlatform || startPlatform.id === targetPlatform.id) return [target]; // 同一平台或無法分類時直接前往地面目標。 //
  const route = []; // 建立依序通過的島嶼與橋梁接點。 //
  let startCenterGate = null; // 保存起始衛星平台的中央橋口。 //
  if (startPlatform.id !== 'central') { // 若主角不在中央島先走向目前平台的橋。 //
    const startBridge = bridgeList.find((item) => item.platform.id === startPlatform.id); // 找到起始平台直連中央的橋梁。 //
    if (!startBridge) return [target]; // 沒有橋梁資料時使用直接目標作為備援。 //
    const gates = bridgeGates(startBridge); // 計算起始平台側的橋梁接點。 //
    route.push(gates.satellite, gates.middle, gates.center); // 從起始平台經橋返回中央步道。 //
    startCenterGate = gates.center; // 保存中央側接點以便跨園區規劃。 //
  } // 結束起始平台接橋路徑。 //
  if (targetPlatform.id !== 'central') { // 若目標在衛星平台就加入對應出島路徑。 //
    const targetBridge = bridgeList.find((item) => item.platform.id === targetPlatform.id); // 找到目標平台直連中央的橋梁。 //
    if (!targetBridge) return [target]; // 沒有橋梁資料時使用直接目標作為備援。 //
    const gates = bridgeGates(targetBridge); // 計算目標平台側的橋梁接點。 //
    const perimeterStart = startCenterGate ?? { x: position.x, z: position.z }; // 使用原平台橋口或主角中央島起點。 //
    route.push(...getCentralPerimeterPath(perimeterStart, gates.center)); // 沿中央外圍步道接到目標橋口並繞過噴泉。 //
    route.push(gates.center, gates.middle, gates.satellite); // 從中央經目標橋進入衛星平台。 //
    if (targetPlatform.id === 'rural') { // 先沿房屋與樹列外側的安全步道進入鄉村平台。 //
      const westLaneX = targetPlatform.x - targetPlatform.size / 2 + 0.3; // 設定房屋西側且仍在平台內的行走走道。 //
      const southLaneZ = targetPlatform.z - targetPlatform.size / 2 + 0.15; // 設定避開南側樹列的入口走道。 //
      route.push({ x: westLaneX, z: southLaneZ }, { x: westLaneX, z: targetPlatform.z - 2.5 }, { x: westLaneX, z: targetPlatform.z }); // 沿南側與西側通道繞過鄉村建物。 //
    } // 結束鄉村平台障礙繞行路徑。 //
  } // 結束目標平台接橋路徑。 //
  route.push(target); // 將最終點加入路徑末端。 //
  return route; // 回傳完整的安全導航路徑。 //
} // 結束跨島路徑規劃函式。 //
function getStampApproachPoint(stamp) { // 讓固定角色集章點停在角色碰撞範圍外。 //
  if (!stamp || !['city', 'rural'].includes(stamp.id)) return stamp; // 其他無固定角色的集章點維持原中心位置。 //
  const platform = platformList.find((item) => item.id === stamp.id); // 取得固定角色所在平台的中心座標。 //
  if (stamp.id === 'rural') return { x: stamp.x - 0.62, z: stamp.z }; // 從房屋間的西側通道靠近里長伯。 //
  const platformDirectionX = platform.x - stamp.x; // 計算由角色朝平台中心的水平方向。 //
  const platformDirectionZ = platform.z - stamp.z; // 計算由角色朝平台中心的深度方向。 //
  const isPlatformCenter = Math.hypot(platformDirectionX, platformDirectionZ) < 0.001; // 判定集章點是否與平台中心重合。 //
  const directionX = isPlatformCenter ? -platform.x : platformDirectionX; // 重合時改用朝中央島的水平方向。 //
  const directionZ = isPlatformCenter ? -platform.z : platformDirectionZ; // 重合時改用朝中央島的深度方向。 //
  const length = Math.max(Math.hypot(directionX, directionZ), 0.0001); // 正規化方向並避免除以零。 //
  const offset = 0.62; // 將終點放在固定角色碰撞圈外且仍位於集章半徑內。 //
  return { x: stamp.x + directionX / length * offset, z: stamp.z + directionZ / length * offset }; // 回傳朝中央橋偏移的可抵達座標。 //
} // 結束固定角色集章接近點計算。 //
function sendPlayerTo(target, stamp = null) { // 將滑鼠或集章標籤目的地交給主角導航。 //
  if (!playerWalker || !isWalkable(target.x, target.z)) return false; // 忽略未生成主角或落在水面的目的地。 //
  const destination = getStampApproachPoint(stamp) ?? target; // 固定角色章改用可停在碰撞圈外的接近點。 //
  playerWalker.waypoints = buildNavigationRoute(destination); // 依所在平台與橋梁建立逐點導航路徑。 //
  playerWalker.targetStamp = stamp; // 保存點擊的集章目標以供抵達後提示。 //
  return true; // 回報導航目的地已成功設定。 //
} // 結束主角目的地設定函式。 //
function addGroupBox(group, width, height, depth, material, x, y, z) { // 建立並加入可旋轉群組的方塊。 //
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material); // 建立指定尺寸的方塊網格。 //
  mesh.position.set(x, y, z); // 將方塊放在群組的區域座標。 //
  mesh.castShadow = true; // 讓方塊投射柔和陰影。 //
  mesh.receiveShadow = true; // 讓方塊接收其他物件的陰影。 //
  group.add(mesh); // 將方塊加入指定群組。 //
  return mesh; // 回傳網格供後續調整。 //
} // 結束群組方塊建立函式。 //
function addModernHome(x, z, rotation, wallColor) { // 建立帶玻璃窗與太陽能板的現代住宅。 //
  const home = new THREE.Group(); // 建立可旋轉的住宅群組。 //
  const wall = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.76 }); // 建立淺色現代外牆材質。 //
  const glass = new THREE.MeshStandardMaterial({ color: '#76c9d5', emissive: '#28515b', emissiveIntensity: 0.2, roughness: 0.22, metalness: 0.18 }); // 建立藍綠色玻璃窗材質。 //
  const roof = new THREE.MeshStandardMaterial({ color: '#41565a', roughness: 0.82 }); // 建立深灰色平屋頂材質。 //
  addGroupBox(home, 1.55, 1.34, 1.48, wall, 0, 1.65, 0); // 建立住宅主體方塊。 //
  addGroupBox(home, 1.27, 0.43, 1.2, wall, 0.06, 2.5, -0.08); // 建立錯位的上層立方體。 //
  addGroupBox(home, 1.72, 0.14, 1.65, roof, 0, 2.43, 0); // 在住宅頂端加上寬闊屋簷。 //
  addGroupBox(home, 0.62, 0.06, 0.72, new THREE.MeshStandardMaterial({ color: '#263d46', metalness: 0.48, roughness: 0.42 }), -0.28, 2.76, -0.12); // 在屋頂裝上太陽能板。 //
  for (const windowX of [-0.44, 0.44]) { // 在住宅正面配置左右玻璃窗。 //
    addGroupBox(home, 0.36, 0.46, 0.045, glass, windowX, 1.75, 0.757); // 安裝一樓正面玻璃窗。 //
    addGroupBox(home, 0.32, 0.29, 0.045, glass, windowX, 2.5, 0.615); // 安裝二樓正面玻璃窗。 //
  } // 結束正面窗戶配置。 //
  addGroupBox(home, 0.27, 0.52, 0.05, materials.bench, 0.34, 1.34, 0.76); // 安裝木色入口門板。 //
  home.position.set(x, 0, z); // 將住宅底部放到城市平台表面。 //
  home.rotation.y = rotation; // 調整住宅朝向以形成街區排列。 //
  scene.add(home); // 將住宅加入場景。 //
  addBoxCollider(x, z, 0.8, 0.76, rotation); // 登記現代住宅外牆的旋轉方框碰撞範圍。 //
} // 結束現代住宅建立函式。 //
function addCityRealtor(platform) { // 建立站在都市集章點旁的固定女房仲。 //
  cityRealtor = makeChibi({ shirtColor: '#17191e', pantsColor: '#17191e', hairColor: '#30231f', dog: false, hat: false, glasses: true, skirtColor: '#111318' }); // 建立黑色套裝裙、深色頭髮與眼鏡的房仲公仔。 //
  cityRealtor.group.position.set(platform.x - 2.65, 0.935, platform.z); // 將房仲腳底放到都市平台並固定在集章圈中心。 //
  cityRealtor.group.rotation.y = Math.PI / 2; // 讓房仲面向走近她的中央橋梁。 //
  cityRealtor.isWaving = true; // 標記房仲需要持續揮手。 //
  const blouse = new THREE.MeshStandardMaterial({ color: '#f5f0e5', roughness: 0.88 }); // 建立黑西裝內搭的暖白襯衫材質。 //
  const collar = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.13, 3), blouse); // 建立小型三角襯衫領片。 //
  collar.position.set(0, 1.3, 0.17); // 將白色領片放在西裝上衣領口。 //
  collar.rotation.z = Math.PI; // 將領片尖角朝向西裝胸前。 //
  cityRealtor.group.add(collar); // 將襯衫領片加入房仲公仔。 //
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.018), new THREE.MeshStandardMaterial({ color: '#d8b15c', metalness: 0.2, roughness: 0.55 })); // 建立小巧的金色識別牌。 //
  badge.position.set(-0.09, 1.08, 0.205); // 將識別牌別在西裝胸口。 //
  cityRealtor.group.add(badge); // 將房仲識別牌加入角色。 //
  addCircleCollider(platform.x - 2.65, platform.z, 0.2); // 讓主角能靠近房仲但不會穿過她。 //
  wavingCharacters.push(cityRealtor); // 將房仲加入固定角色揮手動畫清單。 //
  window.cityRealtor = cityRealtor; // 提供房仲角色參照供瀏覽器與後續互動使用。 //
} // 結束固定房仲建立函式。 //
function addVillageChief(platform) { // 建立站在鄉村集章點旁固定揮手的里長伯。 //
  const chief = makeChibi({ shirtColor: '#f5f0df', pantsColor: '#555346', hairColor: '#77766a', dog: false, hat: false, sleeveless: true }); // 建立白背心、灰髮與深色長褲的長者公仔。 //
  chief.group.position.set(platform.x, 0.935, platform.z); // 將里長伯腳底放到鄉村平台並固定在集章點。 //
  chief.group.rotation.y = Math.atan2(-platform.x, -platform.z); // 讓里長伯面向通往中央的鄉村橋梁。 //
  chief.isWaving = true; // 標記里長伯需要持續揮手。 //
  const straw = new THREE.MeshStandardMaterial({ color: '#bda36b', roughness: 0.96 }); // 建立稻草色斗笠材質。 //
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.035, 14), straw); // 建立寬圓形斗笠帽簷。 //
  brim.position.y = 1.75; // 將寬帽簷放在里長伯頭頂。 //
  chief.group.add(brim); // 將斗笠帽簷掛在角色上。 //
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.37, 0.25, 12), straw); // 建立向上收尖的低多邊形斗笠。 //
  crown.position.y = 1.88; // 將斗笠錐頂放在帽簷上。 //
  crown.castShadow = true; // 讓斗笠投射柔和陰影。 //
  chief.group.add(crown); // 將斗笠主體掛在角色上。 //
  addCircleCollider(platform.x, platform.z, 0.18); // 設定較小碰撞範圍，讓主角能靠近里長伯集章。 //
  wavingCharacters.push(chief); // 將固定里長伯加入持續揮手動畫清單。 //
  window.villageChief = chief; // 提供固定里長伯角色參照供瀏覽器與後續互動使用。 //
} // 結束固定里長伯建立函式。 //
function addRuralHome(x, z, rotation, wallColor) { // 建立紅磚牆與深色尖頂的鄉村住宅。 //
  const home = new THREE.Group(); // 建立可旋轉的鄉村住宅群組。 //
  const wall = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.92 }); // 建立飽和暖色外牆。 //
  const windowMaterial = new THREE.MeshStandardMaterial({ color: '#9ad9df', emissive: '#396a6c', emissiveIntensity: 0.16, roughness: 0.3 }); // 建立淡藍色窗戶玻璃。 //
  const roofMaterial = new THREE.MeshStandardMaterial({ color: '#75412d', flatShading: true, roughness: 0.95 }); // 建立低多邊形赭紅屋頂。 //
  addGroupBox(home, 1.48, 1.28, 1.42, wall, 0, 1.62, 0); // 建立鄉村住宅主體。 //
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.95, 4), roofMaterial); // 建立四面尖頂屋頂。 //
  roof.position.set(0, 2.72, 0); // 將屋頂安裝在主體上方。 //
  roof.rotation.y = Math.PI / 4; // 讓屋頂邊緣對齊方形屋身。 //
  roof.castShadow = true; // 讓屋頂投射柔和陰影。 //
  home.add(roof); // 將屋頂加入住宅群組。 //
  for (const windowX of [-0.42, 0.42]) { // 在鄉村住宅正面配置兩扇窗。 //
    addGroupBox(home, 0.32, 0.43, 0.045, windowMaterial, windowX, 1.7, 0.727); // 安裝面向步道的窗戶。 //
  } // 結束鄉村窗戶配置。 //
  addGroupBox(home, 0.28, 0.58, 0.05, materials.bench, 0, 1.27, 0.73); // 在正面中央安裝木門。 //
  addGroupBox(home, 0.14, 0.5, 0.14, roofMaterial, 0.4, 3.08, -0.32); // 在屋頂後側加上小型煙囪。 //
  home.position.set(x, 0, z); // 將住宅底部放到鄉村平台表面。 //
  home.rotation.y = rotation; // 旋轉住宅以呈現自然錯落感。 //
  scene.add(home); // 將鄉村住宅加入場景。 //
  addBoxCollider(x, z, 0.76, 0.73, rotation); // 登記鄉村住宅外牆的旋轉方框碰撞範圍。 //
} // 結束鄉村住宅建立函式。 //
function addHighriseTower(x, z, stories, wallColor, glassColor) { // 建立有規律窗格與屋頂設備的低多邊形高樓。 //
  const tower = new THREE.Group(); // 建立單棟高樓的零件群組。 //
  const width = 1.52; // 設定大樓正面寬度。 //
  const depth = 1.62; // 設定大樓側面深度。 //
  const height = 2.55 + stories * 0.39; // 依樓層數計算大樓總高度。 //
  const wall = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.84 }); // 建立大樓外牆材質。 //
  const glass = new THREE.MeshStandardMaterial({ color: glassColor, emissive: '#233e4d', emissiveIntensity: 0.17, roughness: 0.26, metalness: 0.18 }); // 建立深藍灰玻璃帷幕材質。 //
  const trim = new THREE.MeshStandardMaterial({ color: '#e5ddd0', roughness: 0.8 }); // 建立窗框與樓層邊緣材質。 //
  addGroupBox(tower, width, height, depth, wall, 0, height / 2 + 0.05, 0); // 建立方正的大樓主體。 //
  addGroupBox(tower, width + 0.2, 0.16, depth + 0.2, trim, 0, height + 0.14, 0); // 在樓頂加上突出屋簷收邊。 //
  addGroupBox(tower, 0.12, 0.5, 0.12, materials.metal, 0, height + 0.46, -0.25); // 在屋頂裝設低矮天線。 //
  for (let floor = 0; floor < stories; floor += 1) { // 依樓層高度排列高樓窗戶。 //
    const windowY = 0.42 + floor * 0.61; // 計算目前樓層窗戶的中心高度。 //
    for (const windowX of [-0.42, 0.42]) { // 在正面左右兩側安裝玻璃窗。 //
      addGroupBox(tower, 0.34, 0.4, 0.055, glass, windowX, windowY, depth / 2 + 0.04); // 安裝正面藍灰色窗格。 //
      addGroupBox(tower, 0.055, 0.44, 0.07, trim, windowX, windowY, depth / 2 + 0.075); // 為正面窗戶加上淺色窗框。 //
    } // 結束目前樓層的正面窗戶配置。 //
    addGroupBox(tower, width + 0.04, 0.055, depth + 0.04, trim, 0, windowY - 0.29, 0); // 用細腰線分隔高樓樓層。 //
  } // 結束全部樓層窗戶配置。 //
  addGroupBox(tower, 0.52, 0.48, 0.07, glass, 0, 0.42, depth / 2 + 0.045); // 在大樓底層安裝深色玻璃入口。 //
  tower.position.set(x, 0.93, z); // 將高樓底部放到平台表面。 //
  scene.add(tower); // 將完成的大樓加入場景。 //
  addBoxCollider(x, z, width / 2, depth / 2); // 登記高樓外牆的方框碰撞範圍。 //
} // 結束高樓模型建立函式。 //
function addHighriseDistrict(platform) { // 在右側平台排列四棟不同高度的高樓。 //
  const towers = [ // 定義大樓座標、樓層數與立面色彩。 //
    { x: -1.42, z: -1.38, floors: 5, wall: '#8fa9ad', glass: '#557e8c' }, // 設定西南側的五層青灰大樓。 //
    { x: 1.42, z: -1.38, floors: 6, wall: '#d1b795', glass: '#638492' }, // 設定東南側較高的六層商辦大樓。 //
    { x: -1.42, z: 1.38, floors: 4, wall: '#aeb8b2', glass: '#547785' }, // 設定西北側的四層淺灰大樓。 //
    { x: 1.42, z: 1.38, floors: 5, wall: '#bf9d82', glass: '#527988' } // 設定東北側的五層暖灰大樓。 //
  ]; // 結束高樓群配置資料。 //
  for (const building of towers) { // 逐一建造高樓街區的建築。 //
    addHighriseTower(platform.x + building.x, platform.z + building.z, building.floors, building.wall, building.glass); // 依各棟設定建立窗格高樓。 //
  } // 結束高樓建造迴圈。 //
  addBox(0.52, 0.035, 6.7, materials.bridge, platform.x, 0.95, platform.z, false); // 在高樓間鋪設窄版步行街。 //
  addLamp(platform.x - 3.25, platform.z); // 在步行街西端設置街燈。 //
  addLamp(platform.x + 3.25, platform.z); // 在步行街東端設置街燈。 //
} // 結束高樓街區建立函式。 //
function createShopSign(label, backgroundColor) { // 將繁體中文商店招牌繪製成 Three.js 貼圖。 //
  const canvas = document.createElement('canvas'); // 建立離屏畫布繪製店面招牌。 //
  canvas.width = 512; // 設定招牌貼圖的寬度。 //
  canvas.height = 128; // 設定招牌貼圖的高度。 //
  const context = canvas.getContext('2d'); // 取得招牌文字的 2D 繪圖環境。 //
  context.fillStyle = backgroundColor; // 設定招牌底色。 //
  context.fillRect(0, 0, canvas.width, canvas.height); // 填滿整張招牌畫布。 //
  context.fillStyle = '#fffdf1'; // 設定招牌文字為暖白色。 //
  context.font = 'bold 72px "Noto Sans TC", sans-serif'; // 選擇容易辨識的粗體中文字型。 //
  context.textAlign = 'center'; // 將招牌文字水平置中。 //
  context.textBaseline = 'middle'; // 將招牌文字垂直置中。 //
  context.fillText(label, canvas.width / 2, canvas.height / 2); // 繪製繁體中文商店名稱。 //
  const texture = new THREE.CanvasTexture(canvas); // 將招牌畫布轉成 Three.js 貼圖。 //
  texture.colorSpace = THREE.SRGBColorSpace; // 使用標準 sRGB 顯示招牌色彩。 //
  return new THREE.MeshBasicMaterial({ map: texture }); // 建立不受場景陰影影響的清晰招牌材質。 //
} // 結束商店招牌貼圖函式。 //
function addConvenienceStore(platform) { // 建立有玻璃門面與招牌的便利商店。 //
  const store = new THREE.Group(); // 建立超商外牆與門面的組合群組。 //
  const wall = new THREE.MeshStandardMaterial({ color: '#e7dfc9', roughness: 0.86 }); // 建立淺暖灰色商店外牆。 //
  const glass = new THREE.MeshStandardMaterial({ color: '#72bec6', emissive: '#214c54', emissiveIntensity: 0.18, roughness: 0.24, metalness: 0.12 }); // 建立明亮藍綠色玻璃門窗。 //
  const stripe = new THREE.MeshStandardMaterial({ color: '#4b9980', roughness: 0.78 }); // 建立商店招牌框與綠色裝飾線。 //
  addGroupBox(store, 3.55, 1.78, 1.85, wall, 0, 1.02, 0); // 建立寬敞的便利商店主體。 //
  addGroupBox(store, 3.72, 0.18, 1.98, stripe, 0, 1.94, 0); // 在商店入口上方加上綠色招牌框。 //
  addGroupBox(store, 1.02, 0.92, 0.055, glass, -0.9, 0.96, 0.94); // 安裝左側大型櫥窗。 //
  addGroupBox(store, 1.02, 0.92, 0.055, glass, 0.9, 0.96, 0.94); // 安裝右側大型櫥窗。 //
  addGroupBox(store, 0.55, 0.98, 0.07, glass, 0, 0.99, 0.95); // 在中央安裝便利商店玻璃入口。 //
  addGroupBox(store, 3.12, 0.43, 0.09, createShopSign('便利商店', '#3b826c'), 0, 1.94, 0.99); // 放上繁體中文便利商店招牌。 //
  addGroupBox(store, 3.65, 0.12, 0.22, materials.rail, 0, 1.52, 1.02); // 在門面上緣加上黃色遮雨棚邊條。 //
  store.position.set(platform.x, 0.85, platform.z + 1.3); // 將超商底部放在商業平台後側地面。 //
  scene.add(store); // 將便利商店加入場景。 //
  addBoxCollider(platform.x, platform.z + 1.3, 1.78, 0.93); // 登記便利商店的外牆碰撞範圍。 //
} // 結束便利商店模型建立函式。 //
function addMarketStall(platform, xOffset, canopyColor, label) { // 建立有條紋遮棚與櫃檯的小吃攤位。 //
  const stall = new THREE.Group(); // 建立攤販遮棚與櫃檯群組。 //
  const pole = new THREE.MeshStandardMaterial({ color: '#514943', roughness: 0.82 }); // 建立深灰棕色攤位支柱。 //
  const counter = new THREE.MeshStandardMaterial({ color: '#ad7951', roughness: 0.9 }); // 建立木色攤位櫃檯。 //
  addGroupBox(stall, 1.05, 0.56, 0.72, counter, 0, 0.4, 0); // 建立面向步道的木製櫃檯。 //
  for (const postX of [-0.44, 0.44]) { // 在攤位左右兩側安裝遮棚支柱。 //
    for (const postZ of [-0.29, 0.29]) { // 在攤位前後兩側安裝支柱。 //
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 1.52, 6), pole); // 建立從地面延伸到遮棚的深色攤位支架。 //
      post.position.set(postX, 0.88, postZ); // 將支架底部放到櫃檯四角的地面。 //
      stall.add(post); // 將支架加入攤位。 //
    } // 結束攤位前後支架配置。 //
  } // 結束攤位支柱配置。 //
  const stripeMaterial = new THREE.MeshStandardMaterial({ color: canopyColor, roughness: 0.82 }); // 建立攤位遮棚的主色材質。 //
  const cream = new THREE.MeshStandardMaterial({ color: '#fff0d3', roughness: 0.94 }); // 建立遮棚暖白條紋材質。 //
  for (let stripeIndex = 0; stripeIndex < 4; stripeIndex += 1) { // 在攤位頂部交錯排列遮棚條紋。 //
    addGroupBox(stall, 0.27, 0.12, 0.86, stripeIndex % 2 === 0 ? stripeMaterial : cream, -0.405 + stripeIndex * 0.27, 1.55, 0); // 拼出紅白或綠白相間的布棚。 //
  } // 結束遮棚條紋配置。 //
  const produce = new THREE.MeshStandardMaterial({ color: label === '水果' ? '#e5a84b' : '#e8894f', roughness: 0.88 }); // 依攤位類型設定食材展示色。 //
  addSphere(0.1, produce, -0.23, 0.78, 0.18, 7); // 在櫃檯上擺放第一份小型商品。 //
  addSphere(0.1, materials.leafLight, 0.02, 0.78, 0.18, 7); // 在櫃檯上擺放第二份小型商品。 //
  addSphere(0.1, produce, 0.27, 0.78, 0.18, 7); // 在櫃檯上擺放第三份小型商品。 //
  addGroupBox(stall, 0.82, 0.2, 0.035, createShopSign(label, '#685347'), 0, 1.22, 0.38); // 在攤位前緣標示販售品項。 //
  stall.position.set(platform.x + xOffset, 0.86, platform.z - 1.72); // 將攤位櫃檯底部放在超商前方地面。 //
  scene.add(stall); // 將完成的攤位加入場景。 //
  addBoxCollider(platform.x + xOffset, platform.z - 1.72, 0.56, 0.39); // 登記攤位櫃檯與支架的碰撞範圍。 //
} // 結束小吃攤位模型建立函式。 //
function addCommercialDistrict(platform) { // 組合便利商店與三座各具色彩的街邊攤販。 //
  addConvenienceStore(platform); // 在商業平台後側設置便利商店。 //
  addMarketStall(platform, -2.35, '#d95f48', '小吃'); // 在左側設置紅白遮棚小吃攤。 //
  addMarketStall(platform, 0, '#4d9479', '飲料'); // 在中間設置綠白遮棚飲料攤。 //
  addMarketStall(platform, 2.35, '#dfad49', '水果'); // 在右側設置黃白遮棚水果攤。 //
  addLamp(platform.x - 3.35, platform.z + 2.95); // 在商店街角落增設一盞路燈。 //
  addLamp(platform.x + 3.35, platform.z + 2.95); // 在另一側街角增設一盞路燈。 //
} // 結束商業街區景觀函式。 //
function addCentralFountain(x, z) { // 建立有水盤、噴泉柱與水流的圓形雕像。 //
  const firstFountainPart = scene.children.length; // 記錄噴泉零件加入場景前的物件數量。 //
  const stone = new THREE.MeshStandardMaterial({ color: '#e8e2cc', roughness: 0.82 }); // 建立暖白色噴泉石材。 //
  const water = new THREE.MeshStandardMaterial({ color: '#58b9cb', roughness: 0.28, metalness: 0.12, transparent: true, opacity: 0.88 }); // 建立藍綠色噴泉池水面。 //
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.38, 0.24, 12), stone); // 建立八角形圓形噴泉底座。 //
  basin.position.set(x, 1.08, z); // 將底座放在中央平台表面。 //
  basin.castShadow = true; // 讓噴泉底座投射柔和陰影。 //
  basin.receiveShadow = true; // 讓噴泉底座接收陰影。 //
  scene.add(basin); // 將噴泉底座加入場景。 //
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.055, 16), water); // 建立圓形池內水面。 //
  pool.position.set(x, 1.225, z); // 將水面置於噴泉石盤內。 //
  scene.add(pool); // 將水池加入場景。 //
  addCylinder(0.22, 0.34, 0.58, stone, x, 1.5, z, 8); // 建立中央雕像的第一層石柱。 //
  addCylinder(0.13, 0.2, 0.36, materials.rail, x, 1.96, z, 8); // 建立中央雕像的黃色裝飾柱。 //
  addCylinder(0.72, 0.72, 0.12, stone, x, 2.18, z, 12); // 在雕像上方安裝小型接水盤。 //
  addSphere(0.28, new THREE.MeshStandardMaterial({ color: '#59c4d0', emissive: '#237b88', emissiveIntensity: 0.32 }), x, 2.53, z, 9); // 用球體呈現噴水雕塑頂端水珠。 //
  for (let index = 0; index < 8; index += 1) { // 沿著噴泉外圍佈置低矮噴水柱。 //
    const angle = (Math.PI * 2 * index) / 8; // 計算每根水柱的圓周角度。 //
    const jetX = x + Math.cos(angle) * 0.83; // 計算水柱的水平位置。 //
    const jetZ = z + Math.sin(angle) * 0.83; // 計算水柱的深度位置。 //
    const jet = addCylinder(0.035, 0.07, 0.43, water, jetX, 1.48, jetZ, 6); // 建立從池面噴起的水流。 //
    jet.rotation.z = Math.cos(angle) * 0.32; // 讓水流稍微向外側傾斜。 //
    jet.rotation.x = -Math.sin(angle) * 0.32; // 依圓周方向調整水流角度。 //
    addSphere(0.09, water, jetX + Math.cos(angle) * 0.12, 1.73, jetZ + Math.sin(angle) * 0.12, 7); // 在水柱頂端點綴水珠。 //
  } // 結束噴水柱配置。 //
  const fountainGroup = new THREE.Group(); // 建立整座噴泉共用的縮放群組。 //
  scene.children.slice(firstFountainPart).forEach((part) => { // 將剛建立的噴泉零件整理到同一群組。 //
    scene.remove(part); // 從場景根節點移除目前噴泉零件。 //
    part.position.x -= x; // 將噴泉零件水平座標轉成群組區域座標。 //
    part.position.z -= z; // 將噴泉零件深度座標轉成群組區域座標。 //
    fountainGroup.add(part); // 將噴泉零件加入縮放群組。 //
  }); // 結束噴泉零件群組整理。 //
  fountainGroup.position.set(x, 0, z); // 將群組中心對齊噴泉原本的位置。 //
  fountainGroup.scale.setScalar(1.5); // 將噴水雕像與水盤整體放大一點五倍。 //
  scene.add(fountainGroup); // 將放大的完整噴泉重新加入場景。 //
} // 結束圓形噴泉建立函式。 //
function addCentralGarden(platform) { // 為中央平台鋪設圓形步道與公園植栽。 //
  const path = new THREE.Mesh(new THREE.CircleGeometry(3.9, 48), new THREE.MeshStandardMaterial({ color: '#e7dfc8', roughness: 1 })); // 建立包圍放大噴泉的淡石色圓形步道。 //
  path.rotation.x = -Math.PI / 2; // 將步道平面放平在中央平台上。 //
  path.position.set(platform.x, 1.0, platform.z); // 將步道放在中央平台表面。 //
  path.receiveShadow = true; // 讓步道接收公園樹木的陰影。 //
  scene.add(path); // 將圓形步道加入場景。 //
  addCentralFountain(platform.x, platform.z); // 在步道中心設置圓形噴水雕像。 //
  addCircleCollider(platform.x, platform.z, 2.12); // 阻止角色穿過放大的中央噴泉水池。 //
  for (let index = 0; index < 8; index += 1) { // 沿公園外圍平均配置八棵樹。 //
    const angle = (Math.PI * 2 * index) / 8; // 計算每棵樹在圓環上的角度。 //
    const treeX = Math.cos(angle) * 4.45; // 計算樹木相對公園中心的水平位置。 //
    const treeZ = Math.sin(angle) * 4.45; // 計算樹木相對公園中心的深度位置。 //
    addTree(platform.x + treeX, platform.z + treeZ, 0.48); // 種下環繞廣場且不遮蔽噴泉的低多邊形樹。 //
  } // 結束中央公園環形植栽配置。 //
  addBench(platform.x - 3.4, platform.z, Math.PI / 2); // 在西側步道旁放置長椅。 //
  addBench(platform.x + 3.4, platform.z, -Math.PI / 2); // 在東側步道旁放置長椅。 //
  const lampCornerOffset = platform.size / 2 - 0.85; // 將路燈放在平台四角內縮零點八五格的位置。 //
  for (const xSign of [-1, 1]) { // 遍歷平台左右兩側的角落。 //
    for (const zSign of [-1, 1]) { // 遍歷平台前後兩側的角落。 //
      addLamp(platform.x + xSign * lampCornerOffset, platform.z + zSign * lampCornerOffset); // 在四個角落各安裝一盞路燈。 //
    } // 結束前後角落配置。 //
  } // 結束中央公園四角路燈配置。 //
} // 結束中央公園景觀函式。 //
function addPlatform(platform) { // 建立指定尺寸的平台與對應主題景觀。 //
  const deck = new THREE.Mesh(new THREE.BoxGeometry(platform.size, 0.58, platform.size), [hazardMaterial, hazardMaterial, materials.deck, materials.deck, hazardMaterial, hazardMaterial]); // 用黃黑斜紋標示較大的平台側邊。 //
  deck.position.set(platform.x, 0.69, platform.z); // 將平台頂面統一設為行走地面高度。 //
  deck.castShadow = true; // 讓平台外側投射柔和陰影。 //
  deck.receiveShadow = true; // 讓平台頂面接收陰影。 //
  scene.add(deck); // 將平台加入場景。 //
  addSphere(0.17, materials.rail, platform.x - platform.size * 0.42, 1.15, platform.z - platform.size * 0.42, 7); // 在平台角落放置貼地黃色定位點。 //
  addSphere(0.17, materials.rail, platform.x + platform.size * 0.42, 1.15, platform.z + platform.size * 0.42, 7); // 在對角放置第二個貼地定位點。 //
  if (platform.type === 'central') { // 為最大平台建造噴泉廣場與公園設施。 //
    addCentralGarden(platform); // 鋪設圓形步道、噴泉、長椅與樹木。 //
  } else if (platform.type === 'city') { // 為左側城市平台配置現代住宅街區。 //
    addModernHome(platform.x - 1.7, platform.z - 1.65, -0.12, '#d7e5df'); // 建立第一棟帶玻璃窗的現代住宅。 //
    addModernHome(platform.x + 1.65, platform.z - 1.65, 0.12, '#e3d8c9'); // 建立第二棟灰白色現代住宅。 //
    addModernHome(platform.x - 1.7, platform.z + 1.7, 0.1, '#c6d9d5'); // 建立第三棟城市住宅。 //
    addModernHome(platform.x + 1.65, platform.z + 1.7, -0.16, '#ebd6c6'); // 建立第四棟暖色現代住宅。 //
    addLamp(platform.x, platform.z); // 在街區中央設置共用路燈。 //
    addCityRealtor(platform); // 在城市集章點旁安置固定揮手的女房仲。 //
  } else if (platform.type === 'rural') { // 為左上方平台配置鄉村住宅與樹林。 //
    addRuralHome(platform.x - 1.65, platform.z - 1.55, -0.12, '#c94d36'); // 建立第一間紅磚鄉村屋。 //
    addRuralHome(platform.x + 1.55, platform.z - 1.55, 0.1, '#d77b46'); // 建立第二間橘色鄉村屋。 //
    addRuralHome(platform.x - 1.65, platform.z + 1.55, 0.15, '#e0a265'); // 建立第三間暖色鄉村屋。 //
    addRuralHome(platform.x + 1.55, platform.z + 1.55, -0.1, '#be563d'); // 建立第四間紅色鄉村屋。 //
    for (const [treeX, treeZ] of [[-3.25, -3.15], [0, -3.3], [3.25, -3.1], [-3.3, 3.1], [0, 3.3], [3.25, 3.15]]) { // 在房屋周圍種植鄉村樹群。 //
      addTree(platform.x + treeX, platform.z + treeZ, 0.57); // 用樹幹與低多邊形樹冠豐富鄉村景色。 //
    } // 結束鄉村樹木配置。 //
    addVillageChief(platform); // 在鄉村樹屋集章點安置固定揮手的里長伯。 //
  } else if (platform.type === 'highrise') { // 為右側平台配置多層高樓街區。 //
    addHighriseDistrict(platform); // 建立四棟高樓與中間步行街。 //
  } else if (platform.type === 'commercial') { // 為右下方平台配置超商與攤販街。 //
    addCommercialDistrict(platform); // 建立便利商店和三座彩色遮棚攤位。 //
  } else { // 為其餘衛星平台配置休閒公園設施。 //
    addTree(platform.x - 2.45, platform.z - 2.15, 0.7); // 在綠園一側種植景觀樹。 //
    addTree(platform.x + 2.35, platform.z + 2.2, 0.66); // 在對側補上另一棵景觀樹。 //
    addBench(platform.x + 1.5, platform.z - 1.6, -0.3); // 在步道邊放置公園長椅。 //
    addLamp(platform.x - 1.65, platform.z + 1.8); // 在花園角落設置路燈。 //
    addSphere(0.38, new THREE.MeshStandardMaterial({ color: '#e6bb57', roughness: 0.88 }), platform.x, 1.3, platform.z, 7); // 放置低矮的暖黃色花圃中心裝飾。 //
  } // 結束平台主題景觀設定。 //
} // 結束平台建立函式。 //
function createBridgeData(platform) { // 計算中央平台與衛星平台間的長橋位置。 //
  const distanceX = platform.x; // 取得衛星平台相對中央的水平距離。 //
  const distanceZ = platform.z; // 取得衛星平台相對中央的深度距離。 //
  const distance = Math.hypot(distanceX, distanceZ); // 計算兩平台中心點之間的距離。 //
  const directionX = distanceX / distance; // 計算橋梁的水平單位方向。 //
  const directionZ = distanceZ / distance; // 計算橋梁的深度單位方向。 //
  const dominantAxis = Math.max(Math.abs(directionX), Math.abs(directionZ)); // 計算射線穿過方形平台邊緣的比例。 //
  const centerStart = platformList[0].size / 2 / dominantAxis; // 計算橋梁離開中央方形平台的位置。 //
  const outerStart = distance - platform.size / 2 / dominantAxis; // 計算橋梁進入衛星平台的位置。 //
  const bridgeLength = outerStart - centerStart + 0.68; // 增加橋梁伸入兩座平台的長度。 //
  const middleDistance = (centerStart + outerStart) / 2; // 計算橋梁的中心點距離。 //
  const angle = Math.atan2(directionZ, directionX); // 計算橋梁沿水面延伸的角度。 //
  const centerX = directionX * middleDistance; // 計算橋梁中心的水平座標。 //
  const centerZ = directionZ * middleDistance; // 計算橋梁中心的深度座標。 //
  return { platform, directionX, directionZ, angle, centerX, centerZ, centerStart, outerStart, bridgeLength, width: 2.5 }; // 回傳造橋與行走邊界共用的幾何資料。 //
} // 結束橋梁資料計算函式。 //
function addBridge(bridge) { // 建立具有黃色雙層欄杆的加長橋梁。 //
  const group = new THREE.Group(); // 建立可整體旋轉的橋梁群組。 //
  const deck = new THREE.Mesh(new THREE.BoxGeometry(bridge.bridgeLength, 0.26, bridge.width), materials.bridge); // 建立加寬的淡木色橋面。 //
  deck.position.y = 0.85; // 將橋面頂部接到統一的平台走道高度。 //
  deck.castShadow = true; // 讓橋梁投射柔和陰影。 //
  deck.receiveShadow = true; // 讓橋面接收行人與欄杆陰影。 //
  group.add(deck); // 將橋面放入橋梁群組。 //
  for (const sideZ of [-bridge.width / 2, bridge.width / 2]) { // 在橋面兩側裝上黃色欄杆。 //
    for (const postX of [-bridge.bridgeLength / 2 + 0.18, 0, bridge.bridgeLength / 2 - 0.18]) { // 沿長橋安裝三組支柱。 //
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.72, 7), materials.rail); // 建立粗實的黃色欄杆立柱。 //
      post.position.set(postX, 1.39, sideZ); // 將欄杆立柱立在橋面兩側。 //
      post.castShadow = true; // 讓欄杆立柱投射陰影。 //
      group.add(post); // 將立柱加入橋梁群組。 //
    } // 結束欄杆支柱配置。 //
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(bridge.bridgeLength, 0.12, 0.12), materials.rail); // 建立橋面上方的黃色扶手。 //
    topRail.position.set(0, 1.73, sideZ); // 將扶手連接整段橋面。 //
    topRail.castShadow = true; // 讓扶手投射柔和陰影。 //
    group.add(topRail); // 將上方扶手加入橋梁群組。 //
    const lowerRail = new THREE.Mesh(new THREE.BoxGeometry(bridge.bridgeLength, 0.075, 0.075), materials.rail); // 建立橋面下方的第二道護欄。 //
    lowerRail.position.set(0, 1.24, sideZ); // 將第二道護欄固定在立柱中段。 //
    group.add(lowerRail); // 將第二道護欄加入橋梁群組。 //
  } // 結束雙側黃色欄杆配置。 //
  group.position.set(bridge.centerX, 0, bridge.centerZ); // 將整座橋移至計算好的水面座標。 //
  group.rotation.y = -bridge.angle; // 將橋梁旋轉至對準兩座平台。 //
  scene.add(group); // 將橋梁加入場景。 //
} // 結束加長橋梁建立函式。 //
function addWater() { // 建立大面積淡藍色水面與細微波紋。 //
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), materials.water); // 建立延伸至遠方的水面。 //
  water.rotation.x = -Math.PI / 2; // 將平面轉為水平水面。 //
  water.position.y = 0.1; // 讓水面位於浮島與陰影下方。 //
  water.receiveShadow = true; // 讓水面接收平台投下的柔和陰影。 //
  scene.add(water); // 將水面加入場景。 //
  const rippleMaterial = new THREE.MeshStandardMaterial({ color: '#b5e8e8', transparent: true, opacity: 0.58, roughness: 1 }); // 建立低對比水波線材質。 //
  for (let row = -5; row <= 5; row += 1) { // 在場景外圍安排稀疏水波。 //
    for (let column = -2; column <= 2; column += 1) { // 讓水波分布在平台周圍。 //
      const ripple = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.3, 12), rippleMaterial); // 建立細薄的圓形水波。 //
      ripple.rotation.x = -Math.PI / 2; // 將圓形水波攤平在水面。 //
      ripple.position.set(column * 4.7 + (row % 2) * 1.1, 0.13, row * 2.1); // 錯位排列水波避免制式網格。 //
      ripple.scale.set(1.25, 0.62, 1); // 將水波壓成自然的橢圓。 //
      scene.add(ripple); // 將水波加進場景。 //
    } // 結束單列水波配置。 //
  } // 結束全部水波配置。 //
} // 結束水面建立函式。 //
function addLighting() { // 建立柔和環境光與右上方日照。 //
  const ambient = new THREE.HemisphereLight('#f5ffff', '#739b8d', 2.15); // 用天空與地面環境光照亮陰影面。 //
  scene.add(ambient); // 將環境光加入場景。 //
  const sun = new THREE.DirectionalLight('#fff0ce', 3.1); // 建立帶暖色的方向日光。 //
  sun.position.set(-7, 16, 10); // 將陽光由左上方照向平台。 //
  sun.castShadow = true; // 啟用日光投射的物件陰影。 //
  sun.shadow.mapSize.set(2048, 2048); // 設定高解析度陰影貼圖。 //
  sun.shadow.camera.left = -17; // 擴大陰影攝影機左側範圍。 //
  sun.shadow.camera.right = 17; // 擴大陰影攝影機右側範圍。 //
  sun.shadow.camera.top = 15; // 擴大陰影攝影機上側範圍。 //
  sun.shadow.camera.bottom = -15; // 擴大陰影攝影機下側範圍。 //
  sun.shadow.bias = -0.00015; // 減少陰影表面的條紋瑕疵。 //
  sun.shadow.radius = 5; // 柔化樹木與欄杆投下的陰影邊緣。 //
  scene.add(sun); // 將日光加入場景。 //
} // 結束光源設定函式。 //
const bridgeList = platformList.slice(1).map((platform) => createBridgeData(platform)); // 為四座衛星平台各自建立一條通往中央的橋。 //
const walkers = []; // 保存主角、行人與自行車騎士的行走控制資料。 //
const pressedKeys = new Set(); // 記錄主角目前按下的移動按鍵。 //
const wavingCharacters = []; // 保存需要持續揮手的固定角色。 //
let cityRealtor = null; // 保存現代都市平台的固定女房仲。 //
let realtorGreetingVisible = false; // 記錄房仲是否已向找到她的主角打招呼。 //
let villageChiefGreetingVisible = false; // 記錄里長伯是否已向主角顯示歡迎對話。 //
let playerWalker = null; // 保存可由方向鍵或滑鼠命令控制的主角。 //
let stampProgressElement = null; // 保存左上角的集章進度文字元件。 //
let stampInfoPanel = null; // 保存集章後顯示地點說明的面板。 //
let stampInfoTitle = null; // 保存地點說明面板的標題元件。 //
let stampInfoDescription = null; // 保存地點說明面板的內容元件。 //
let appearancePanelElement = null; // 保存登入時主角造型設定面板。 //
let appearanceScrimElement = null; // 保存登入設定期間的全畫面遮罩。 //
let appearanceEditButton = null; // 保存重新開啟主角造型設定的按鈕。 //
const stampLocations = [ // 定義五個可以前往集章的島嶼地點。 //
  { id: 'fountain', name: '噴泉公園', description: '在中央噴水雕像旁歇歇腳，欣賞環形花園。', x: 0, z: -3.05 }, // 設定中央公園噴泉集章點。 //
  { id: 'city', name: '現代城市', description: '穿梭玻璃窗映著天空的現代住宅街區。', x: -14.65, z: 0 }, // 設定左側現代城市集章點。 //
  { id: 'rural', name: '鄉村樹屋', description: '走進紅瓦小屋與綠樹環繞的鄉村島。', x: -9, z: 12 }, // 設定左上鄉村平台集章點。 //
  { id: 'highrise', name: '高樓廣場', description: '抬頭看看高樓窗格，沿著街心步道散步。', x: 12, z: 0 }, // 設定右側高樓街區集章點。 //
  { id: 'market', name: '熱鬧商店街', description: '逛逛便利商店與攤位，挑一份街頭點心。', x: 9, z: -15.25 } // 設定右下商業區集章點。 //
]; // 結束五個集章地點設定。 //
const randomFrom = (items) => items[Math.floor(Math.random() * items.length)]; // 從色票或平台清單中隨機挑選一項。 //
const dogColors = ['#dda15e', '#343a40', '#7f5539']; // 設定小狗可使用的三種指定毛色。 //
const shirtColors = ['#e76f51', '#3d8190', '#e9b949', '#758b55', '#d17b9a', '#6685bb']; // 定義 NPC 上衣的隨機色票。 //
const pantsColors = ['#334155', '#5b4636', '#566c5b', '#485a78', '#80654c']; // 定義 NPC 褲子的隨機色票。 //
const hairColors = ['#30251f', '#573d2b', '#9a6738', '#393b3e', '#bd8b52']; // 定義 NPC 頭髮的隨機色票。 //
const hatColors = ['#e5b64a', '#497d78', '#c86145', '#d9d4c3']; // 定義 NPC 帽子的隨機色票。 //
const playerAppearance = { shirtColor: '#3d8190', pantsColor: '#334155', hairColor: '#30251f', hatColor: '#e5b64a', dog: true, hat: true }; // 保存主角登入時選擇的造型設定。 //
let appearanceSetupOpen = true; // 預設在公園入口先顯示主角造型設定。 //
let cameraOrbitYaw = 0; // 保存滑鼠拖曳時的水平環視角度。 //
let cameraOrbitPitch = 0; // 保存滑鼠拖曳時的垂直環視角度。 //
let scenePointerStart = null; // 保存場景點擊或拖曳的初始座標。 //
function makeChibi(options = {}) { // 建立可設定服裝、髮色、帽子與跟隨小狗的吉祥物。 //
  const shirtColor = options.shirtColor ?? '#3f8290'; // 讀取上衣顏色或使用預設的藍綠色。 //
  const pantsColor = options.pantsColor ?? '#36485b'; // 讀取褲子顏色或使用預設的深藍灰色。 //
  const hairColor = options.hairColor ?? '#392b25'; // 讀取頭髮顏色或使用預設的深棕色。 //
  const hat = options.hat ?? false; // 讀取是否戴帽子的設定。 //
  const dogEnabled = options.dog ?? false; // 讀取是否需要小狗跟隨的設定。 //
  const dogDistance = options.dogDistance ?? 1.5; // 設定小狗預設落後主角一點五格。 //
  const character = new THREE.Group(); // 建立角色根群組供定位與轉向。 //
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.78 }); // 建立指定顏色的上衣材質。 //
  const pants = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.86 }); // 建立指定顏色的褲子材質。 //
  const hair = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.95 }); // 建立指定顏色的頭髮材質。 //
  const skin = new THREE.MeshStandardMaterial({ color: '#f0c3a0', roughness: 0.9 }); // 建立溫暖自然的膚色材質。 //
  const shoes = new THREE.MeshStandardMaterial({ color: '#334446', roughness: 0.92 }); // 建立深色鞋子的材質。 //
  const armMaterial = options.sleeveless ? skin : shirt; // 無袖背心角色露出膚色手臂，其他角色維持衣袖顏色。 //
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 9), skin); // 用球體製作約零點四六格高的頭部。 //
  head.position.set(0, 1.51, 0); // 將頭部放在身體上方。 //
  head.castShadow = true; // 讓頭部投射柔和陰影。 //
  character.add(head); // 將球形頭部加入角色。 //
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.238, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2), hair); // 用半球形網格製作低多邊形髮帽。 //
  hairCap.position.set(0, 1.56, -0.015); // 將頭髮覆在頭頂與後腦位置。 //
  hairCap.castShadow = true; // 讓頭髮投射陰影。 //
  character.add(hairCap); // 將頭髮加入角色。 //
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.29, 4, 8), shirt); // 用膠囊形身體建立約頭部一點五倍的身長。 //
  torso.position.set(0, 0.98, 0); // 將身體放在角色軀幹位置。 //
  torso.castShadow = true; // 讓身體投射柔和陰影。 //
  character.add(torso); // 將身體加入角色。 //
  const eyes = new THREE.MeshStandardMaterial({ color: '#36484a', roughness: 0.76 }); // 建立深色眼睛材質。 //
  for (const eyeX of [-0.078, 0.078]) { // 在臉部左右兩側安裝眼睛。 //
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.027, 7, 6), eyes); // 建立小型圓眼。 //
    eye.position.set(eyeX, 1.53, 0.211); // 將眼睛放在頭部前側。 //
    character.add(eye); // 將眼睛加入角色。 //
  } // 結束眼睛配置。 //
  if (options.glasses) { // 依角色設定加上低多邊形眼鏡。 //
    const frameMaterial = new THREE.MeshBasicMaterial({ color: '#28383a', side: THREE.DoubleSide }); // 建立深色眼鏡框材質。 //
    for (const lensX of [-0.078, 0.078]) { // 在左右眼前方各裝上一片鏡框。 //
      const lens = new THREE.Mesh(new THREE.RingGeometry(0.031, 0.044, 12), frameMaterial); // 建立薄邊圓形鏡框。 //
      lens.position.set(lensX, 1.53, 0.238); // 將鏡框放在眼睛前方。 //
      character.add(lens); // 將鏡框加入角色臉部。 //
    } // 結束左右鏡框配置。 //
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, 0.012), frameMaterial); // 建立連接左右鏡框的鼻樑。 //
    bridge.position.set(0, 1.53, 0.239); // 將鼻樑放在兩眼中央。 //
    character.add(bridge); // 將眼鏡鼻樑加入角色臉部。 //
  } // 結束眼鏡設定。 //
  const armPivots = []; // 保存肩膀關節群組以供走路動畫擺動。 //
  for (const side of [-1, 1]) { // 建立左右兩隻手臂。 //
    const pivot = new THREE.Group(); // 建立手臂肩關節群組。 //
    pivot.position.set(side * 0.27, 1.19, 0); // 將關節安裝在身體兩側。 //
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.31, 3, 7), armMaterial); // 用膠囊形網格製作上臂。 //
    arm.position.y = -0.23; // 將手臂從肩關節垂下。 //
    arm.castShadow = true; // 讓手臂投射陰影。 //
    pivot.add(arm); // 將手臂掛在肩關節群組上。 //
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 7, 6), skin); // 用小球製作手掌。 //
    hand.position.y = -0.45; // 將手掌接在手臂末端。 //
    pivot.add(hand); // 將手掌掛在肩關節群組上。 //
    character.add(pivot); // 將肩關節群組加入角色身體。 //
    armPivots.push(pivot); // 保存關節供前後擺臂動畫使用。 //
  } // 結束雙臂建立。 //
  const legPivots = []; // 保存髖部關節群組以供走路動畫擺腿。 //
  for (const side of [-1, 1]) { // 建立左右兩條腿。 //
    const pivot = new THREE.Group(); // 建立腿部髖關節群組。 //
    pivot.position.set(side * 0.12, 0.68, 0); // 將髖關節安裝在身體下方。 //
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.34, 3, 7), pants); // 用膠囊形網格製作褲腿。 //
    leg.position.y = -0.26; // 將褲腿從髖關節垂下。 //
    leg.castShadow = true; // 讓褲腿投射陰影。 //
    pivot.add(leg); // 將褲腿掛在髖關節群組上。 //
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.11, 2, 6), shoes); // 用短膠囊製作角色鞋子。 //
    foot.position.set(0, -0.49, 0.055); // 將鞋子放在腿部最下方。 //
    pivot.add(foot); // 將鞋子掛在髖關節群組上。 //
    character.add(pivot); // 將髖關節群組加入角色身體。 //
    legPivots.push(pivot); // 保存關節供走路動畫擺腿使用。 //
  } // 結束雙腿建立。 //
  if (options.skirtColor) { // 傳入裙裝顏色時改用低多邊形西裝裙。 //
    const skirtMaterial = new THREE.MeshStandardMaterial({ color: options.skirtColor, roughness: 0.84 }); // 建立指定顏色的西裝裙材質。 //
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.29, 0.29, 8), skirtMaterial); // 建立向下微展的八面裙擺。 //
    skirt.position.set(0, 0.69, 0); // 將裙擺放在腰部與腿部關節上方。 //
    skirt.castShadow = true; // 讓西裝裙投射自然陰影。 //
    character.add(skirt); // 將西裝裙加入角色身體。 //
  } // 結束西裝裙設定。 //
  const hatMaterial = new THREE.MeshStandardMaterial({ color: options.hatColor ?? '#e5b64a', roughness: 0.88 }); // 建立指定或預設的帽子顏色材質。 //
  const hatGroup = new THREE.Group(); // 建立可整體顯示或隱藏的帽子群組。 //
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.065, 10), hatMaterial); // 用扁圓柱製作帽簷。 //
  brim.position.y = 1.755; // 將帽簷放在頭頂。 //
  hatGroup.add(brim); // 將帽簷加入帽子群組。 //
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 9), hatMaterial); // 用短圓柱製作帽頂。 //
  crown.position.y = 1.88; // 將帽頂安裝在帽簷上。 //
  crown.castShadow = true; // 讓帽子投射陰影。 //
  hatGroup.add(crown); // 將帽頂加入帽子群組。 //
  hatGroup.visible = hat; // 依登入設定決定是否顯示帽子。 //
  character.add(hatGroup); // 將帽子群組掛在角色頭部。 //
  character.position.set(options.x ?? 0, 0.935, options.z ?? 0); // 將角色腳底放在統一的平台地面高度。 //
  character.castShadow = true; // 設定角色根群組的陰影旗標。 //
  scene.add(character); // 將角色加入 Three.js 場景。 //
  const chibi = { group: character, torso, shirtMaterial: shirt, pantsMaterial: pants, hairMaterial: hair, hairCap, hatMaterial, hatGroup, armPivots, legPivots, dog: null, dogDistance, walkPhase: 0, isCyclist: false, bikeWheels: [] }; // 保存可編輯材質、帽子、小狗與動畫狀態。 //
  if (dogEnabled) { // 如果選擇帶狗同行就建立一隻隨機毛色的小狗。 //
    chibi.dog = addFollowerDog(randomFrom(dogColors)); // 從三種指定毛色中隨機挑選小狗顏色。 //
  } // 結束小狗選擇設定。 //
  return chibi; // 回傳可動畫與可自訂的角色物件。 //
} // 結束主角與 NPC 建立函式。 //
function applyPlayerAppearance(character, appearance) { // 即時套用主角的衣物、頭髮、帽子與小狗設定。 //
  character.shirtMaterial.color.set(appearance.shirtColor); // 更新主角上衣顏色。 //
  character.pantsMaterial.color.set(appearance.pantsColor); // 更新主角褲子顏色。 //
  character.hairMaterial.color.set(appearance.hairColor); // 更新主角頭髮顏色。 //
  character.hatMaterial.color.set(appearance.hatColor); // 更新帽子顏色。 //
  character.armPivots.forEach((pivot) => { pivot.children[0].material = character.shirtMaterial; }); // 讓兩隻袖子同步使用上衣材質。 //
  character.legPivots.forEach((pivot) => { pivot.children[0].material = character.pantsMaterial; }); // 讓兩條褲腿同步使用褲子材質。 //
  character.hairCap.material = character.hairMaterial; // 讓半球髮帽同步使用頭髮材質。 //
  character.hatGroup.visible = appearance.hat; // 依選項顯示或隱藏主角帽子。 //
  character.dogDistance = 1.5; // 維持小狗預設落後主角一點五格。 //
  if (appearance.dog && !character.dog) { // 開啟小狗跟隨但目前沒有小狗時建立一隻。 //
    character.dog = addFollowerDog(randomFrom(dogColors)); // 從指定小狗色票中隨機建立跟隨犬。 //
    const dogPosition = trailPosition(playerWalker, playerWalker.travelled - character.dogDistance); // 沿著主角已走路徑取樣小狗初始位置。 //
    character.dog.position.set(dogPosition.x, 0.95, dogPosition.z); // 將小狗腳底放在主角身後的一點五格處。 //
  } else if (!appearance.dog && character.dog) { // 關閉小狗跟隨且目前有小狗時移除。 //
    scene.remove(character.dog); // 將小狗從場景中移除。 //
    character.dog = null; // 清除主角的小狗物件參照。 //
  } // 結束跟隨小狗切換。 //
} // 結束主角造型設定函式。 //
function addFollowerDog(color) { // 用球體和膠囊建立可跟隨行人的低多邊形小狗。 //
  const dog = new THREE.Group(); // 建立小狗的根群組。 //
  dog.userData.legPivots = []; // 保存四隻腳的關節供步態動畫使用。 //
  const fur = new THREE.MeshStandardMaterial({ color, roughness: 0.96 }); // 依指定色票建立小狗毛色。 //
  const muzzle = new THREE.MeshStandardMaterial({ color: '#ead7bd', roughness: 0.9 }); // 建立淺色口鼻材質。 //
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 3, 7), fur); // 用膠囊製作小狗身體。 //
  body.rotation.x = Math.PI / 2; // 將身體膠囊橫放朝向前方。 //
  body.position.set(0, 0.42, 0); // 將小狗身體置於低矮站姿。 //
  dog.add(body); // 將身體加入小狗群組。 //
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 9, 7), fur); // 用球體製作小狗頭部。 //
  head.position.set(0, 0.51, 0.32); // 將頭部放在身體前方。 //
  head.castShadow = true; // 讓小狗頭部投射陰影。 //
  dog.add(head); // 將頭部加入小狗群組。 //
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.105, 7, 6), muzzle); // 建立淺色口鼻小球。 //
  snout.position.set(0, 0.46, 0.48); // 將口鼻放在頭部前端。 //
  dog.add(snout); // 將口鼻加入小狗群組。 //
  for (const earX of [-0.14, 0.14]) { // 在小狗頭頂左右裝上耳朵。 //
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), fur); // 用小球製作短耳朵。 //
    ear.scale.set(0.75, 1.4, 0.8); // 將耳朵拉長成低多邊形輪廓。 //
    ear.position.set(earX, 0.66, 0.29); // 將耳朵放在頭頂兩側。 //
    dog.add(ear); // 將耳朵加入小狗群組。 //
  } // 結束小狗耳朵配置。 //
  for (const legX of [-0.1, 0.1]) { // 在小狗身體左右安裝四條短腿。 //
    for (const legZ of [-0.16, 0.19]) { // 分別在身體前後安裝腿部。 //
      const pivot = new THREE.Group(); // 建立單隻狗腳的關節群組。 //
      pivot.position.set(legX, 0.2, legZ); // 將關節放在狗身體下方四角。 //
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.11, 2, 6), fur); // 用短膠囊製作小狗腿。 //
      leg.position.y = -0.06; // 將狗腳懸掛在關節下方並保留擺動空間。 //
      pivot.add(leg); // 將狗腳掛在自己的關節群組上。 //
      dog.add(pivot); // 將狗腳關節加入小狗身體。 //
      dog.userData.legPivots.push(pivot); // 保存狗腳關節供動畫逐一更新。 //
    } // 結束前後腿位置設定。 //
  } // 結束四肢建立。 //
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 2, 6), fur); // 用短膠囊製作翹起的尾巴。 //
  tail.position.set(0, 0.59, -0.26); // 將尾巴放在小狗身體後端。 //
  tail.rotation.x = -0.75; // 讓尾巴略微向上翹起。 //
  dog.add(tail); // 將尾巴加入小狗群組。 //
  dog.position.set(0, 0.95, 0); // 將小狗腳底放在可行走地面高度。 //
  scene.add(dog); // 將小狗加入場景以便沿路徑移動。 //
  return dog; // 回傳小狗群組供跟隨控制器更新位置。 //
} // 結束小狗建立函式。 //
function addBicycle(character) { // 為角色加上兩輪腳踏車、車架與把手。 //
  const rider = new THREE.Group(); // 建立獨立的騎士坐姿群組。 //
  [...character.group.children].forEach((part) => rider.add(part)); // 將頭部、身體和四肢移入騎士群組。 //
  rider.position.set(0, 0.12, -0.22); // 將騎士抬至座墊上方並略微後移。 //
  character.group.add(rider); // 將騎士姿勢群組掛回移動根節點。 //
  character.riderGroup = rider; // 保存騎士群組供動畫調整身體姿勢。 //
  character.torso.rotation.x = -0.12; // 讓騎士上身稍微前傾以貼近把手。 //
  const bicycle = new THREE.Group(); // 建立腳踏車零件群組。 //
  const frame = new THREE.MeshStandardMaterial({ color: '#3e6870', metalness: 0.38, roughness: 0.48 }); // 建立藍綠色金屬車架材質。 //
  const tire = new THREE.MeshStandardMaterial({ color: '#354244', roughness: 0.95 }); // 建立深灰色輪胎材質。 //
  const hub = new THREE.MeshStandardMaterial({ color: '#e8b642', metalness: 0.22, roughness: 0.5 }); // 建立黃色輪轂材質。 //
  const rear = new THREE.Vector3(0, 0.34, -0.52); // 設定後輪軸心位置。 //
  const front = new THREE.Vector3(0, 0.34, 0.52); // 設定前輪軸心位置。 //
  const crank = new THREE.Vector3(0, 0.43, -0.02); // 設定腳踏車曲柄位置。 //
  const seat = new THREE.Vector3(0, 0.82, -0.34); // 設定座墊支柱頂端位置。 //
  const handle = new THREE.Vector3(0, 0.84, 0.32); // 設定把手位置。 //
  const wheelGeometry = new THREE.TorusGeometry(0.31, 0.045, 6, 12); // 建立低多邊形的兩個腳踏車輪圈。 //
  wheelGeometry.rotateY(Math.PI / 2); // 將輪圈轉到沿前進方向的垂直圓面。 //
  const wheels = []; // 保存輪圈以便行進時轉動。 //
  for (const axle of [rear, front]) { // 建立前輪和後輪。 //
    const wheel = new THREE.Mesh(wheelGeometry, tire); // 將輪圈幾何與深色輪胎材質組合。 //
    wheel.position.copy(axle); // 將輪子放到對應軸心。 //
    wheel.castShadow = true; // 讓腳踏車輪胎投射陰影。 //
    bicycle.add(wheel); // 將輪子加入腳踏車群組。 //
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 6), hub); // 建立小型黃色輪轂。 //
    center.position.copy(axle); // 將輪轂放在輪軸中心。 //
    bicycle.add(center); // 將輪轂加入腳踏車群組。 //
    wheels.push(wheel); // 保存輪子以供動畫更新。 //
  } // 結束前後輪組裝。 //
  const addRod = (start, end, radius = 0.035, material = frame) => { // 建立連接任意兩點的圓柱車架。 //
    const direction = new THREE.Vector3().subVectors(end, start); // 計算車架管的延伸方向。 //
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 6), material); // 建立六角柱車架管。 //
    rod.position.copy(start).add(end).multiplyScalar(0.5); // 將車架管放在端點的中間。 //
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); // 將圓柱旋轉至連接兩個端點。 //
    rod.castShadow = true; // 讓車架投射細緻陰影。 //
    bicycle.add(rod); // 將車架管加入腳踏車群組。 //
  }; // 結束車架管建立函式。 //
  addRod(rear, crank); // 連接後輪與曲柄。 //
  addRod(crank, seat); // 連接曲柄與座墊支柱。 //
  addRod(seat, rear); // 閉合後三角車架。 //
  addRod(crank, front); // 連接曲柄與前輪。 //
  addRod(front, handle); // 連接前輪與把手。 //
  addRod(handle, seat, 0.027); // 用較細的上管連接把手與座墊。 //
  addRod(new THREE.Vector3(-0.2, 0.86, 0.31), new THREE.Vector3(0.2, 0.86, 0.31), 0.045); // 加上橫向腳踏車把手。 //
  addRod(new THREE.Vector3(-0.18, 0.88, -0.35), new THREE.Vector3(0.18, 0.88, -0.35), 0.06, materials.bench); // 安裝暖木色座墊。 //
  bicycle.position.y = 0.06; // 將輪胎底部對齊平台地面。 //
  character.group.add(bicycle); // 將腳踏車放在騎士角色下方。 //
  character.bikeWheels = wheels; // 保存輪圈供騎乘動畫轉動。 //
  character.isCyclist = true; // 標記角色為自行車騎士。 //
} // 結束腳踏車建立函式。 //
function animateWalk(character, time, walking = true) { // 讓角色手腳與小狗四腳以正弦波前後擺動。 //
  const swing = walking ? Math.sin(time) * 0.56 : 0; // 依移動狀態計算自然的擺動角度。 //
  const armRest = character.isCyclist ? -0.42 : 0; // 讓騎士手臂維持向前扶把的基礎角度。 //
  const armSwing = character.isCyclist ? swing * 0.16 : swing; // 限制騎乘時手臂的小幅晃動。 //
  character.armPivots[0].rotation.x = armRest + armSwing; // 讓左臂扶把並隨移動輕微擺動。 //
  character.armPivots[1].rotation.x = armRest - armSwing; // 讓右臂扶把並與左臂反向晃動。 //
  const pedalSwing = walking ? Math.sin(time * 0.65) * 0.82 : 0; // 以較慢頻率產生踩踏時的上下腿部循環。 //
  character.legPivots[0].rotation.x = character.isCyclist ? pedalSwing : -swing; // 讓騎士左腳踩踏或行人左腿前後擺動。 //
  character.legPivots[1].rotation.x = character.isCyclist ? -pedalSwing : swing; // 讓騎士右腳與左腳反相踩踏。 //
  const dogSwing = walking ? Math.sin(time) * 0.48 : 0; // 依行走狀態計算小狗前後擺腳幅度。 //
  character.dog?.userData.legPivots.forEach((pivot, index) => { // 逐一更新小狗四隻腳的關節。 //
    pivot.rotation.x = dogSwing * (index === 0 || index === 3 ? 1 : -1); // 讓對角腳反向擺動形成自然步態。 //
  }); // 結束小狗四腳步態更新。 //
  character.bikeWheels.forEach((wheel) => { wheel.rotation.x -= (character.isCyclist ? pedalSwing : swing) * 0.04; }); // 沿輪軸方向轉動輪圈並配合較慢踩踏節奏。 //
} // 結束角色步行動畫函式。 //
function animateWave(character, time) { // 讓固定房仲抬手持續向來訪者揮手。 //
  character.armPivots[0].rotation.x = 0; // 讓房仲另一隻手自然垂放。 //
  character.armPivots[0].rotation.z = 0; // 保持垂放手臂不旋轉。 //
  character.armPivots[1].rotation.z = 2.45 + Math.sin(time * 5) * 0.24; // 抬起右手並以正弦波左右揮動。 //
  character.armPivots[1].rotation.x = Math.sin(time * 5) * 0.28; // 讓手掌方向隨揮手節奏略微擺動。 //
} // 結束固定房仲揮手動畫。 //
function squareLoop(platform, halfSize) { // 取得平台內側四角組成的安全巡迴路徑。 //
  return [ // 依順時針順序回傳方形路徑節點。 //
    { x: platform.x - halfSize, z: platform.z - halfSize }, // 設定西南角路徑點。 //
    { x: platform.x + halfSize, z: platform.z - halfSize }, // 設定東南角路徑點。 //
    { x: platform.x + halfSize, z: platform.z + halfSize }, // 設定東北角路徑點。 //
    { x: platform.x - halfSize, z: platform.z + halfSize } // 設定西北角路徑點。 //
  ]; // 結束方形巡迴路徑。 //
} // 結束平台方形路徑函式。 //
function createPlatformRoute(platform) { // 為中央公園建立完全位於平台內的巡迴路線。 //
  const loop = squareLoop(platform, platform.size / 2 - 1.4); // 將路徑留在平台邊緣與噴泉之外。 //
  return [...loop, loop[0]]; // 閉合路線形成持續行走的迴圈。 //
} // 結束平台內巡迴路徑函式。 //
function createBridgeRoute(bridge) { // 建立從衛星平台走到中央並沿橋返回的封閉路徑。 //
  const satellite = bridge.platform; // 取得橋梁連接的衛星平台資料。 //
  const unitX = bridge.directionX; // 取得衛星平台方向的水平分量。 //
  const unitZ = bridge.directionZ; // 取得衛星平台方向的深度分量。 //
  const center = platformList[0]; // 取得中央公園平台資料。 //
  const satelliteHalf = satellite.size / 2 - 1.3; // 設定衛星平台內側巡迴路徑半徑。 //
  const centerHalf = center.size / 2 - 1.35; // 設定中央噴泉外圍的巡迴路徑半徑。 //
  const satelliteFoot = { x: satellite.x - unitX * satelliteHalf / Math.max(Math.abs(unitX), Math.abs(unitZ)), z: satellite.z - unitZ * satelliteHalf / Math.max(Math.abs(unitX), Math.abs(unitZ)) }; // 計算衛星平台靠近中央的內側步道點。 //
  const centerFoot = { x: unitX * centerHalf / Math.max(Math.abs(unitX), Math.abs(unitZ)), z: unitZ * centerHalf / Math.max(Math.abs(unitX), Math.abs(unitZ)) }; // 計算中央平台靠近衛星島的外圍步道點。 //
  const satelliteGate = { x: unitX * (bridge.outerStart + 0.18), z: unitZ * (bridge.outerStart + 0.18) }; // 計算衛星平台上的橋梁入口。 //
  const centerGate = { x: unitX * (bridge.centerStart - 0.18), z: unitZ * (bridge.centerStart - 0.18) }; // 計算中央平台上的橋梁入口。 //
  const bridgeMidpoint = { x: bridge.centerX, z: bridge.centerZ }; // 取得橋梁中心的安全行走點。 //
  const satelliteCorners = squareLoop(satellite, satelliteHalf); // 建立衛星平台內側的四角路徑。 //
  const nearest = satelliteCorners.reduce((best, point, index) => { // 找出最接近橋梁入口的巡迴角落。 //
    const distance = Math.hypot(point.x - satelliteFoot.x, point.z - satelliteFoot.z); // 計算目前角落與步道點的距離。 //
    return distance < best.distance ? { index, distance } : best; // 保留距離最短的角落索引。 //
  }, { index: 0, distance: Infinity }).index; // 以最短距離結果完成角落搜尋。 //
  const orderedSatelliteCorners = satelliteCorners.map((_, offset) => satelliteCorners[(nearest + offset) % satelliteCorners.length]); // 從最靠近橋梁的角落開始排列巡迴點。 //
  const centerCorners = squareLoop(center, centerHalf); // 建立中央噴泉外圍四角路徑。 //
  const nearestCenter = centerCorners.reduce((best, point, index) => { // 找出最接近中央橋入口的角落。 //
    const distance = Math.hypot(point.x - centerFoot.x, point.z - centerFoot.z); // 計算目前角落與中央步道點的距離。 //
    return distance < best.distance ? { index, distance } : best; // 保留距離最短的中央角落索引。 //
  }, { index: 0, distance: Infinity }).index; // 以最短距離結果完成中央角落搜尋。 //
  const orderedCenterCorners = centerCorners.map((_, offset) => centerCorners[(nearestCenter + offset) % centerCorners.length]); // 從橋梁最近的角落開始巡迴公園。 //
  return [satelliteFoot, ...orderedSatelliteCorners, satelliteFoot, satelliteGate, bridgeMidpoint, centerGate, centerFoot, ...orderedCenterCorners, centerFoot, centerGate, bridgeMidpoint, satelliteGate, satelliteFoot]; // 串起兩座平台與橋梁並回到起點。 //
} // 結束跨島巡迴路徑函式。 //
function isWalkable(x, z) { // 確認座標落在平台表面或黃色欄杆橋面範圍內。 //
  const onPlatform = platformList.some((platform) => Math.abs(x - platform.x) <= platform.size / 2 - 0.1 && Math.abs(z - platform.z) <= platform.size / 2 - 0.1); // 測試座標是否在任一平台的安全內緣。 //
  if (onPlatform) return true; // 位於平台內便允許角色繼續移動。 //
  return bridgeList.some((bridge) => { // 逐一檢查每座橋的局部座標範圍。 //
    const offsetX = x - bridge.centerX; // 計算角色相對橋中心的水平位移。 //
    const offsetZ = z - bridge.centerZ; // 計算角色相對橋中心的深度位移。 //
    const along = offsetX * bridge.directionX + offsetZ * bridge.directionZ; // 計算沿橋方向的距離。 //
    const across = -offsetX * bridge.directionZ + offsetZ * bridge.directionX; // 計算橫越橋面的距離。 //
    return Math.abs(along) <= bridge.bridgeLength / 2 + 0.05 && Math.abs(across) <= bridge.width / 2 - 0.16; // 限制行人與自行車留在橋面寬度內。 //
  }); // 結束橋梁邊界檢查。 //
} // 結束平台與橋梁碰撞範圍判定。 //
function trailPosition(agent, distance) { // 依照移動歷史取樣小狗落後主角的精確位置。 //
  const trail = agent.trail; // 讀取主角已經走過的路徑座標。 //
  for (let index = 1; index < trail.length; index += 1) { // 尋找涵蓋目標跟隨距離的歷史線段。 //
    const previous = trail[index - 1]; // 取得目標位置前一筆路徑座標。 //
    const next = trail[index]; // 取得目標位置後一筆路徑座標。 //
    if (next.distance >= distance) { // 找到包含小狗目標距離的相鄰點。 //
      const span = Math.max(next.distance - previous.distance, 0.0001); // 避免角色停止時發生除以零。 //
      const ratio = THREE.MathUtils.clamp((distance - previous.distance) / span, 0, 1); // 計算兩點間的插值比例。 //
      return { x: THREE.MathUtils.lerp(previous.x, next.x, ratio), z: THREE.MathUtils.lerp(previous.z, next.z, ratio) }; // 回傳沿著角色走過路徑的落後位置。 //
    } // 結束目標距離判斷。 //
  } // 結束路徑取樣搜尋。 //
  return trail[0]; // 尚未累積足夠移動時讓小狗待在初始後方位置。 //
} // 結束小狗跟隨路徑取樣函式。 //
function createWalker(character, route, speed, settings = {}) { // 建立自動巡路或鍵盤控制角色的行走狀態。 //
  const startIndex = settings.startIndex ?? 0; // 允許 NPC 從路線不同節點出發避免聚集。 //
  const routeIndex = startIndex % route.length; // 將起點限制在有效路線節點範圍。 //
  const start = route[routeIndex]; // 取得角色的初始路徑座標。 //
  const next = route[(routeIndex + 1) % route.length]; // 取得第一個移動方向的下一個路徑點。 //
  character.group.position.set(start.x, 0.935, start.z); // 將角色腳底放在平台或橋面地面。 //
  character.group.rotation.y = Math.atan2(next.x - start.x, next.z - start.z); // 讓角色面向路徑前方。 //
  const trail = [{ distance: 0, x: start.x, z: start.z }]; // 先記錄角色目前起點作為路徑尾端。 //
  let remaining = character.dogDistance; // 設定沿路線向後搜尋的小狗跟隨距離。 //
  let travelledBack = 0; // 累計沿路線往回取樣的距離。 //
  let current = start; // 記錄目前往回搜尋所在的路徑點。 //
  let previousIndex = (routeIndex - 1 + route.length) % route.length; // 從角色起點的前一個路徑節點開始搜尋。 //
  while (remaining > 0.0001) { // 沿封閉路徑累積到完整的小狗跟隨距離。 //
    const previous = route[previousIndex]; // 取得路線上更早經過的路徑點。 //
    const segmentLength = Math.hypot(current.x - previous.x, current.z - previous.z); // 計算前一段巡行路徑的長度。 //
    if (segmentLength > 0.0001) { // 略過重複路徑點以維持穩定插值。 //
      const step = Math.min(remaining, segmentLength); // 限制回溯距離不超過小狗指定距離。 //
      const ratio = step / segmentLength; // 計算前一段路徑上的插值比例。 //
      travelledBack += step; // 累計目前已向後走過的路徑長度。 //
      trail.push({ distance: -travelledBack, x: THREE.MathUtils.lerp(current.x, previous.x, ratio), z: THREE.MathUtils.lerp(current.z, previous.z, ratio) }); // 沿實際路線保存小狗落後位置。 //
      remaining -= step; // 扣除已完成的回溯距離。 //
      current = previous; // 將前一個路徑點設為下一次回溯起點。 //
    } // 結束有效路徑段判斷。 //
    previousIndex = (previousIndex - 1 + route.length) % route.length; // 繼續往更早的路徑節點回溯。 //
  } // 結束小狗初始跟隨路徑取樣。 //
  trail.reverse(); // 將回溯座標反轉成時間遞增的行走歷史。 //
  if (character.dog) { // 將小狗定位並朝向主人即將行走的路徑方向。 //
    character.dog.position.set(trail[0].x, 0.95, trail[0].z); // 將小狗腳底放在主角路徑上落後指定距離的位置。 //
    character.dog.rotation.y = Math.atan2(trail[1].x - trail[0].x, trail[1].z - trail[0].z); // 依初始路徑切線設定小狗朝向。 //
  } // 結束小狗初始位置與朝向設定。 //
  const walker = { character, route, speed, routeIndex, travelled: 0, trail, player: settings.player ?? false, moving: false, bicyclePhase: Math.random() * Math.PI * 2, waypoints: [], targetStamp: null }; // 保存角色的路徑、點擊目的地與移動狀態。 //
  walkers.push(walker); // 將行走狀態登記到場景更新清單。 //
  if (walker.player) playerWalker = walker; // 登記主角供滑鼠導航與鏡頭跟隨使用。 //
  return walker; // 回傳行走控制資料供外部操作。 //
} // 結束角色行走控制器建立函式。 //
function moveWalker(walker, delta, elapsed) { // 沿著已驗證的平台與橋面路徑推進角色。 //
  const character = walker.character; // 取得目前正在更新的角色。 //
  const position = character.group.position; // 取得角色目前的世界座標。 //
  let moveX = 0; // 初始化角色水平移動方向。 //
  let moveZ = 0; // 初始化角色深度移動方向。 //
  let stepLength = walker.speed * delta; // 以角色速度計算目前影格的最大移動距離。 //
  if (walker.player) { // 由方向鍵或 WASD 控制主角移動。 //
    const horizontal = Number(pressedKeys.has('ArrowRight') || pressedKeys.has('d') || pressedKeys.has('D')) - Number(pressedKeys.has('ArrowLeft') || pressedKeys.has('a') || pressedKeys.has('A')); // 計算主角相對畫面的左右輸入。 //
    const vertical = Number(pressedKeys.has('ArrowUp') || pressedKeys.has('w') || pressedKeys.has('W')) - Number(pressedKeys.has('ArrowDown') || pressedKeys.has('s') || pressedKeys.has('S')); // 計算主角相對畫面的上下輸入。 //
    if (horizontal || vertical) { // 優先處理方向鍵並取消滑鼠自動導航。 //
      walker.waypoints.length = 0; // 清除先前的滑鼠目的地路徑。 //
      walker.targetStamp = null; // 取消先前點選的集章目的地。 //
      camera.updateMatrixWorld(true); // 取得目前斜視攝影機的畫面座標軸。 //
      const screenRight = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); // 取得攝影機畫面向右的世界向量。 //
      const screenUp = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1); // 取得攝影機畫面向上的世界向量。 //
      screenRight.y = 0; // 將畫面向右向量投影到水平地面。 //
      screenUp.y = 0; // 將畫面向上向量投影到水平地面。 //
      screenRight.normalize(); // 正規化地面上的畫面左右方向。 //
      screenUp.normalize(); // 正規化地面上的畫面上下方向。 //
      moveX = screenRight.x * horizontal + screenUp.x * vertical; // 將方向鍵左右上下換算成世界水平移動。 //
      moveZ = screenRight.z * horizontal + screenUp.z * vertical; // 將方向鍵左右上下換算成世界深度移動。 //
      const length = Math.hypot(moveX, moveZ); // 計算相機相對移動向量的長度。 //
      moveX /= length; // 正規化水平方向避免斜向加速。 //
      moveZ /= length; // 正規化深度方向避免斜向加速。 //
    } else if (walker.waypoints.length > 0) { // 沒有方向鍵時沿滑鼠設定的路徑前往目的地。 //
      while (walker.waypoints.length > 0 && Math.hypot(walker.waypoints[0].x - position.x, walker.waypoints[0].z - position.z) < 0.18) walker.waypoints.shift(); // 抵達路徑節點後自動切換下一個節點。 //
      if (walker.waypoints.length > 0) { // 確認仍有尚未抵達的目的地。 //
        const target = walker.waypoints[0]; // 讀取目前要前往的路徑節點。 //
        const distance = Math.hypot(target.x - position.x, target.z - position.z); // 計算角色到目的地的距離。 //
        moveX = (target.x - position.x) / distance; // 朝目的地設定水平移動方向。 //
        moveZ = (target.z - position.z) / distance; // 朝目的地設定深度移動方向。 //
        stepLength = Math.min(stepLength, distance); // 避免跨過目前路徑節點。 //
      } // 結束滑鼠目的地方向計算。 //
    } // 結束主角輸入選擇。 //
  } else { // 讓 NPC 持續沿封閉路徑自行散步。 //
    let target = walker.route[(walker.routeIndex + 1) % walker.route.length]; // 取得目前路線的下一個目的地。 //
    let distance = Math.hypot(target.x - position.x, target.z - position.z); // 計算角色至目的地的距離。 //
    while (distance < 0.16) { // 跳過已經抵達的路徑節點。 //
      walker.routeIndex = (walker.routeIndex + 1) % walker.route.length; // 前進到下一個路徑節點。 //
      target = walker.route[(walker.routeIndex + 1) % walker.route.length]; // 更新下一個移動目的地。 //
      distance = Math.hypot(target.x - position.x, target.z - position.z); // 重新計算至新節點的距離。 //
    } // 結束抵達路徑節點檢查。 //
    moveX = (target.x - position.x) / distance; // 設定 NPC 沿水平方向朝目的地移動。 //
    moveZ = (target.z - position.z) / distance; // 設定 NPC 沿深度方向朝目的地移動。 //
    stepLength = Math.min(stepLength, distance); // 限制 NPC 單一影格的移動不超過目的地。 //
  } // 結束 NPC 自動巡路計算。 //
  const previousX = position.x; // 保存角色移動前的水平座標。 //
  const previousZ = position.z; // 保存角色移動前的深度座標。 //
  if (Math.hypot(moveX, moveZ) > 0.001) { // 只有角色有輸入或導航方向時才測試移動。 //
    const stepX = moveX * stepLength; // 計算目前影格的水平位移。 //
    const stepZ = moveZ * stepLength; // 計算目前影格的深度位移。 //
    const nextX = position.x + stepX; // 計算完整移動後的水平位置。 //
    const nextZ = position.z + stepZ; // 計算完整移動後的深度位置。 //
    const canOccupy = walker.player ? canPlayerOccupy : isWalkable; // 讓主角避開障礙並讓 NPC 避開平台邊界。 //
    if (canOccupy(nextX, nextZ)) { // 完整位移合法時同時更新兩個座標軸。 //
      position.x = nextX; // 更新角色的水平座標。 //
      position.z = nextZ; // 更新角色的深度座標。 //
    } else if (walker.player) { // 碰撞時分開測試兩軸以沿障礙邊緣滑行。 //
      if (canPlayerOccupy(nextX, position.z)) position.x = nextX; // 若水平切向空曠就沿障礙邊滑動。 //
      if (canPlayerOccupy(position.x, nextZ)) position.z = nextZ; // 若深度切向空曠就繼續貼邊滑動。 //
    } // 結束障礙與平台邊界處理。 //
  } // 結束目前影格的移動檢查。 //
  const actualX = position.x - previousX; // 計算碰撞處理後實際水平移動量。 //
  const actualZ = position.z - previousZ; // 計算碰撞處理後實際深度移動量。 //
  walker.moving = Math.hypot(actualX, actualZ) > 0.001; // 依實際位移決定走路動畫狀態。 //
  if (walker.moving) { // 角色移動後更新面向和小狗路徑。 //
    character.group.rotation.y = Math.atan2(actualX, actualZ); // 讓角色面向實際移動的方向。 //
    walker.travelled += Math.hypot(actualX, actualZ); // 累計碰撞滑移後真正走過的路程。 //
    walker.trail.push({ distance: walker.travelled, x: position.x, z: position.z }); // 記錄目前路徑供小狗跟隨。 //
  } // 結束角色實際位移紀錄。 //
  character.walkPhase += delta * (walker.moving ? 9 : 2); // 以穩定時間步進角色的走路相位。 //
  animateWalk(character, character.walkPhase, walker.moving); // 更新主角手腳與自行車輪圈擺動。 //
  if (character.dog) { // 若角色帶狗同行就沿角色走過的軌跡更新狗的位置。 //
    const dogDistance = walker.travelled - character.dogDistance; // 計算小狗在主人歷史路徑上的落後距離。 //
    const dogPosition = trailPosition(walker, dogDistance); // 取樣落後主角指定距離的路徑座標。 //
    const dogPreviousPosition = trailPosition(walker, dogDistance - 0.16); // 取樣小狗身後一小段路徑以判斷面向。 //
    character.dog.position.x = dogPosition.x; // 將小狗放回主角先前走過的水平位置。 //
    character.dog.position.z = dogPosition.z; // 將小狗放回主角先前走過的深度位置。 //
    const dogDirectionX = dogPosition.x - dogPreviousPosition.x; // 計算小狗沿路徑切線的水平方向。 //
    const dogDirectionZ = dogPosition.z - dogPreviousPosition.z; // 計算小狗沿路徑切線的深度方向。 //
    if (Math.hypot(dogDirectionX, dogDirectionZ) > 0.001) character.dog.rotation.y = Math.atan2(dogDirectionX, dogDirectionZ); // 讓小狗跟著主人路徑轉彎並朝前行進。 //
    character.dog.position.y = 0.95 + Math.abs(Math.sin(elapsed * 8 + walker.bicyclePhase)) * 0.025; // 以輕微上下起伏營造小狗步行感。 //
    if (walker.trail.length > 12) { // 路徑點累積過多時移除不再需要的舊點。 //
      while (walker.trail.length > 3 && walker.trail[1].distance < walker.travelled - character.dogDistance - 0.6) walker.trail.shift(); // 保留足以計算跟隨距離的近期路徑。 //
    } // 結束路徑歷史清理。 //
  } // 結束小狗跟隨更新。 //
  if (walker.player) { // 只有玩家主角能完成地點集章。 //
    for (const point of stampLocations) { // 檢查主角是否走進任何集章圓圈。 //
      if (!point.stamped && Math.hypot(position.x - point.x, position.z - point.z) <= 0.72) collectStamp(point); // 進入圓圈後轉綠並顯示地點介紹。 //
    } // 結束集章圓圈觸發檢查。 //
    if (walker.targetStamp?.stamped) walker.targetStamp = null; // 抵達集章地點後清除已完成的導航目標。 //
  } // 結束主角集章判定。 //
} // 結束角色移動與動畫更新函式。 //
function populatePeople() { // 建立可自訂主角、四組遛狗行人與四名自行車騎士。 //
  const protagonist = makeChibi({ ...playerAppearance, dogDistance: 1.5 }); // 依登入設定建立可自訂服裝、帽子與小狗的主角。 //
  window.parkProtagonist = protagonist; // 將主角物件提供給開發者工具或後續互動使用。 //
  createWalker(protagonist, createPlatformRoute(platformList[0]), 1.42, { player: true }); // 讓主角在中央平台使用鍵盤行走。 //
  addPlayerGroundMarker(protagonist); // 在主角腳下加上淡綠色半透明圓形標記。 //
  cameraFollowOffset.copy(camera.position).sub(protagonist.group.position); // 以原始攝影機位置保留地圖初始完整構圖。 //
  for (let index = 0; index < bridgeList.length; index += 1) { // 在四座衛星平台分別配置遛狗者和騎士。 //
    const bridge = bridgeList[index]; // 取得目前平台通往中央的專屬橋梁。 //
    const walker = makeChibi({ shirtColor: randomFrom(shirtColors), pantsColor: randomFrom(pantsColors), hairColor: randomFrom(hairColors), dog: true, hat: Math.random() > 0.5, hatColor: randomFrom(hatColors) }); // 隨機建立一位有小狗同行的行人。 //
    createWalker(walker, createBridgeRoute(bridge), 0.8 + Math.random() * 0.32, { startIndex: index * 3 }); // 讓遛狗者在平台與連接橋上往返散步。 //
    const cyclist = makeChibi({ shirtColor: randomFrom(shirtColors), pantsColor: randomFrom(pantsColors), hairColor: randomFrom(hairColors), dog: false, hat: Math.random() > 0.5, hatColor: randomFrom(hatColors) }); // 隨機建立一位服飾與帽子不同的騎士。 //
    addBicycle(cyclist); // 為騎士加上完整的低多邊形腳踏車。 //
    createWalker(cyclist, createBridgeRoute(bridge), 1.28 + Math.random() * 0.3, { startIndex: index * 3 + 7 }); // 讓自行車沿著平台與橋梁持續騎行。 //
  } // 結束四組遛狗行人與自行車騎士配置。 //
  for (let index = 0; index < 2; index += 1) { // 在中央公園補上一般散步民眾。 //
    const visitor = makeChibi({ shirtColor: randomFrom(shirtColors), pantsColor: randomFrom(pantsColors), hairColor: randomFrom(hairColors), hat: Math.random() > 0.5, hatColor: randomFrom(hatColors) }); // 隨機挑選行人的衣服、頭髮和帽子。 //
    createWalker(visitor, createPlatformRoute(platformList[0]), 0.72 + Math.random() * 0.24, { startIndex: index + 1 }); // 讓行人在中央噴泉公園步道內散步。 //
  } // 結束中央公園散步民眾配置。 //
  window.makeChibi = makeChibi; // 將角色建立函式提供給自訂主角參數。 //
  window.animateWalk = animateWalk; // 將走路動畫函式公開供後續延伸使用。 //
  window.parkDiagnostics = () => ({ // 提供場景規模與角色越界位置供瀏覽器驗證。 //
    platformCount: platformList.length, // 回報平台總數。 //
    bridgeCount: bridgeList.length, // 回報橋梁總數。 //
    walkerCount: walkers.length, // 回報角色總數。 //
    dogFollowerCount: walkers.filter((walker) => walker.character.dog).length, // 回報有小狗同行的角色數量。 //
    cyclistCount: walkers.filter((walker) => walker.character.isCyclist).length, // 回報自行車騎士人數。 //
    realtorWaving: Boolean(cityRealtor?.isWaving), // 回報現代都市房仲是否持續揮手。 //
    realtorGreetingVisible, // 回報房仲歡迎對話是否已顯示。 //
    realtorPosition: cityRealtor?.group.position.toArray() ?? null, // 回報固定房仲目前所在位置。 //
    villageChiefWaving: Boolean(villageChief?.isWaving), // 回報鄉村里長伯是否持續揮手。 //
    villageChiefGreetingVisible, // 回報里長伯歡迎對話是否已顯示。 //
    villageChiefPosition: villageChief?.group.position.toArray() ?? null, // 回報固定里長伯目前所在位置。 //
    stampedCount: stampLocations.filter((point) => point.stamped).length, // 回報已經完成的集章數量。 //
    stampStates: stampLocations.map((point) => ({ id: point.id, stamped: point.stamped })), // 回報五個地點各自的集章狀態。 //
    stampLabels: stampLocations.map((point) => ({ id: point.id, bounds: point.labelBounds, groundScreen: point.groundScreen })), // 回報 p5 標籤與地面圓圈的畫面座標。 //
    playerWaypoints: playerWalker?.waypoints.map((point) => ({ x: point.x, z: point.z })) ?? [], // 回報主角滑鼠導航目前剩餘的路徑節點。 //
    playerNextProbe: (() => { // 計算主角朝目前路徑節點前進時的碰撞結果。 //
      if (!playerWalker?.waypoints.length) return null; // 沒有導航節點時不計算移動探測。 //
      const position = playerWalker.character.group.position; // 取得主角目前世界座標。 //
      const target = playerWalker.waypoints[0]; // 取得主角目前導航目標。 //
      const distance = Math.hypot(target.x - position.x, target.z - position.z); // 計算到下一節點的距離。 //
      const step = Math.min(playerWalker.speed / 60, distance); // 使用一影格的移動量預估下一位置。 //
      const x = position.x + (target.x - position.x) / distance * step; // 計算下一影格水平候選座標。 //
      const z = position.z + (target.z - position.z) / distance * step; // 計算下一影格深度候選座標。 //
      return { target: { x: target.x, z: target.z }, candidate: { x, z }, walkable: isWalkable(x, z), collides: collidesWithObstacle(x, z) }; // 回傳候選位置的邊界與障礙判定。 //
    })(), // 結束下一步碰撞診斷。 //
    targetStamp: playerWalker?.targetStamp?.id ?? null, // 回報主角目前點選的集章目的地。 //
    motion: walkers.map((walker) => ({ player: walker.player, moving: walker.moving, travelled: walker.travelled, routeIndex: walker.routeIndex, position: walker.character.group.position.toArray() })), // 回報每個角色的輸入狀態、累積路程與位置。 //
    pressedKeys: [...pressedKeys], // 回報目前被場景接收的移動按鍵。 //
    invalid: walkers.flatMap((walker, index) => { // 收集所有離開平台或橋面的角色與小狗。 //
      const entries = []; // 建立目前角色的越界項目清單。 //
      const position = walker.character.group.position; // 取得角色根群組的世界座標。 //
      if (!isWalkable(position.x, position.z)) entries.push({ index, kind: walker.character.isCyclist ? 'cyclist' : 'walker', x: position.x, z: position.z, routeIndex: walker.routeIndex }); // 記錄離開可行走面的角色座標。 //
      if (walker.character.dog && !isWalkable(walker.character.dog.position.x, walker.character.dog.position.z)) entries.push({ index, kind: 'dog', x: walker.character.dog.position.x, z: walker.character.dog.position.z }); // 記錄離開可行走面的跟隨犬座標。 //
      return entries; // 回傳目前角色的越界項目。 //
    }), // 結束所有角色邊界掃描。 //
    everyoneInside: walkers.every((walker) => isWalkable(walker.character.group.position.x, walker.character.group.position.z) && (!walker.character.dog || isWalkable(walker.character.dog.position.x, walker.character.dog.position.z))) // 回報是否所有角色都仍在島面或橋面。 //
  }); // 結束場景診斷資料。 //
} // 結束公園行人與交通工具配置。 //
function buildScene() { // 組合水面、五座大型平台、四座橋與行人角色。 //
  addWater(); // 先鋪設淡藍水面與波紋。 //
  addLighting(); // 加入柔和的天空光與日照陰影。 //
  platformList.forEach(addPlatform); // 建立中央噴泉公園與四座衛星平台。 //
  bridgeList.forEach(addBridge); // 以四座加長欄杆橋連接所有衛星平台至中央。 //
  populatePeople(); // 放置主角、遛狗行人、自行車騎士與公園訪客。 //
  addStampMarkers(); // 在五座平台上設置橘色集章圓圈。 //
} // 結束場景組合函式。 //
function addStampMarkers() { // 在每個集章座標放置橘色或綠色地面圓環。 //
  for (const point of stampLocations) { // 逐一建立五個集章地標。 //
    point.stamped = false; // 設定地標的初始未集章狀態。 //
    point.ringMaterial = new THREE.MeshStandardMaterial({ color: '#ed8b3a', emissive: '#6f3513', emissiveIntensity: 0.2, roughness: 0.72 }); // 建立醒目的橘色圓環材質。 //
    point.ring = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.76, 36), point.ringMaterial); // 建立薄邊橘色地面集章圈。 //
    point.ring.rotation.x = -Math.PI / 2; // 將圓環平放在平台表面。 //
    point.ring.position.set(point.x, 0.99, point.z); // 將圓環放在統一平台地面上方。 //
    point.ring.receiveShadow = true; // 讓圓環接收平台陰影。 //
    scene.add(point.ring); // 將集章圓環加入 Three.js 場景。 //
  } // 結束集章圓環建立。 //
} // 結束集章地標建立函式。 //
function collectStamp(point) { // 更新集章圓環、左上進度與地點說明。 //
  if (point.stamped) return; // 已經蓋章的地點不重複計數。 //
  point.stamped = true; // 將目前地點標示為已完成。 //
  if (point.id === 'city') realtorGreetingVisible = true; // 主角完成都市集章時觸發房仲歡迎對話。 //
  if (point.id === 'rural') villageChiefGreetingVisible = true; // 主角完成鄉村集章時觸發里長伯歡迎對話。 //
  point.ringMaterial.color.set('#63ad78'); // 將橘色地面圓環改成綠色。 //
  point.ringMaterial.emissive.set('#1d5631'); // 柔和加亮已完成的綠色圓環。 //
  const completed = stampLocations.filter((location) => location.stamped).length; // 計算目前已蓋章的地點數量。 //
  if (stampProgressElement) { // 確認 p5 集章進度元件已建立。 //
    stampProgressElement.html(completed === stampLocations.length ? '集章完成！五座島都走遍了。' : `集章進度　${completed} / ${stampLocations.length}`); // 顯示集章進度或全部完成訊息。 //
    stampProgressElement.removeClass('stamp-complete'); // 清除上一狀態的完成樣式。 //
    if (completed === stampLocations.length) stampProgressElement.addClass('stamp-complete'); // 全部完成時套用慶祝色彩。 //
  } // 結束集章進度更新。 //
  if (stampInfoTitle) stampInfoTitle.html(point.name); // 顯示剛完成地點的名稱。 //
  if (stampInfoDescription) stampInfoDescription.html(point.description); // 顯示剛完成地點的簡短介紹。 //
  if (stampInfoPanel) stampInfoPanel.show(); // 顯示已造訪地點的說明面板。 //
} // 結束集章狀態更新函式。 //
function drawStampLabels(p) { // 使用 p5 在每個 3D 集章點上方繪製白色膠囊標籤。 //
  p.push(); // 保存 p5 畫布目前的繪圖狀態。 //
  p.textFont('Manrope'); // 使用介面一致的無襯線字體。 //
  p.textSize(12); // 設定膠囊標籤文字大小。 //
  p.textAlign(p.CENTER, p.CENTER); // 將標籤文字置中對齊。 //
  for (const point of stampLocations) { // 逐一投影五個集章標籤到畫面座標。 //
    const projected = new THREE.Vector3(point.x, 2.25, point.z).project(camera); // 將 3D 標籤位置轉成鏡頭投影座標。 //
    const groundProjected = new THREE.Vector3(point.x, 0.96, point.z).project(camera); // 將地面集章圈中心投影到畫面。 //
    const rawX = (projected.x + 1) * p.width / 2; // 將標準化水平座標換成原始畫布像素。 //
    const rawY = (1 - projected.y) * p.height / 2; // 將標準化垂直座標換成原始畫布像素。 //
    const groundX = (groundProjected.x + 1) * p.width / 2; // 取得地面集章圈的水平畫布座標。 //
    const groundY = (1 - groundProjected.y) * p.height / 2; // 取得地面集章圈的垂直畫布座標。 //
    point.groundScreen = { x: groundX, y: groundY }; // 保存地面圓圈實際投影位置供滑鼠導航。 //
    const labelWidth = Math.max(92, p.textWidth(point.name) + 26); // 依地點名稱計算膠囊標籤寬度。 //
    if (projected.z < -1 || projected.z > 1) continue; // 略過目前位於鏡頭前後剪裁範圍外的地標。 //
    const screenX = p.constrain(rawX, labelWidth / 2 + 12, p.width - labelWidth / 2 - 12); // 將標籤水平限制在畫布內側。 //
    const labelY = p.constrain(rawY - 38, 22, p.height - 26); // 將標籤垂直限制在畫布安全範圍。 //
    point.labelBounds = { left: screenX - labelWidth / 2, right: screenX + labelWidth / 2, top: labelY - 15, bottom: labelY + 15 }; // 保存標籤範圍供滑鼠點擊判定。 //
    p.stroke(point.stamped ? '#70aa83' : '#f3a05b'); // 以集章狀態決定標籤外框顏色。 //
    p.strokeWeight(1.5); // 設定清楚但柔和的膠囊外框。 //
    p.fill(255, 250); // 使用半透明白色填滿膠囊標籤。 //
    if (Math.hypot(screenX - groundX, labelY - groundY) > 34) p.line(screenX, labelY + 15, groundX, groundY); // 用引線連接膠囊標籤與實際地面圓圈。 //
    p.rectMode(p.CENTER); // 以中心座標定位圓角標籤。 //
    p.rect(screenX, labelY, labelWidth, 30, 16); // 繪製白色膠囊形地點標籤。 //
    p.noStroke(); // 移除文字外框以維持清晰度。 //
    p.fill(point.stamped ? '#43815b' : '#28484d'); // 依集章狀態設定標籤文字顏色。 //
    p.text(point.name, screenX, labelY + 0.5); // 顯示地點名稱。 //
  } // 結束五個集章標籤繪製。 //
  p.pop(); // 還原 p5 畫布的繪圖狀態。 //
} // 結束 p5 集章標籤繪製函式。 //
function drawGreetingBubble(p, character, message, visible) { // 在固定角色頭頂繪製指定繁體中文問候泡泡。 //
  if (!visible || !character) return; // 尚未找到對應角色時不顯示泡泡。 //
  const anchor = character.group.localToWorld(new THREE.Vector3(0, 2.45, 0)); // 取得角色頭頂上方的世界座標。 //
  const projected = anchor.project(camera); // 將角色頭頂轉成目前鏡頭投影座標。 //
  if (projected.z < -1 || projected.z > 1) return; // 角色不在鏡頭範圍時暫時隱藏對話。 //
  const screenX = (projected.x + 1) * p.width / 2; // 將對話泡泡水平位置換算成畫布像素。 //
  const screenY = (1 - projected.y) * p.height / 2; // 將對話泡泡垂直位置換算成畫布像素。 //
  const width = 196; // 設定完整顯示繁體中文問候語的泡泡寬度。 //
  const height = 38; // 設定緊湊清楚的對話泡泡高度。 //
  const x = p.constrain(screenX, width / 2 + 10, p.width - width / 2 - 10); // 將對話泡泡水平限制在視窗範圍內。 //
  const y = p.constrain(screenY - 14, height / 2 + 10, p.height - height / 2 - 10); // 將對話泡泡垂直限制在視窗範圍內。 //
  p.push(); // 保存目前 p5 標籤畫布狀態。 //
  p.stroke('#579176'); // 使用柔和綠色描繪對話泡泡外框。 //
  p.strokeWeight(1.5); // 設定清楚但不搶眼的泡泡框線。 //
  p.fill(255, 250); // 使用半透明白色填滿對話泡泡。 //
  p.rectMode(p.CENTER); // 以中心座標定位對話泡泡。 //
  p.rect(x, y, width, height, 18); // 繪製白色圓角對話框。 //
  p.triangle(x - 7, y + height / 2 - 1, x + 7, y + height / 2 - 1, x, y + height / 2 + 10); // 在泡泡下方繪製指向房仲的小尾巴。 //
  p.noStroke(); // 移除文字外框避免中文筆畫糊在一起。 //
  p.fill('#315c4d'); // 使用深綠色顯示歡迎文字。 //
  p.textFont('Manrope'); // 使用介面一致的無襯線字體。 //
  p.textSize(13); // 設定對話文字易讀尺寸。 //
  p.textAlign(p.CENTER, p.CENTER); // 將問候語置中顯示。 //
  p.text(message, x, y); // 顯示目前角色的繁體中文歡迎對話。 //
  p.pop(); // 還原 p5 標籤畫布狀態。 //
} // 結束固定角色對話泡泡繪製函式。 //
function drawRealtorBubble(p) { // 繪製現代都市房仲的歡迎泡泡。 //
  drawGreetingBubble(p, cityRealtor, '歡迎來到現代都市', realtorGreetingVisible); // 顯示都市房仲問候語。 //
} // 結束都市房仲對話函式。 //
function drawVillageChiefBubble(p) { // 繪製鄉村里長伯的歡迎泡泡。 //
  drawGreetingBubble(p, villageChief, '歡迎來到鄉村樹屋', villageChiefGreetingVisible); // 顯示里長伯問候語。 //
} // 結束鄉村里長伯對話函式。 //
function updateCameraFollow(delta) { // 以平滑插值讓斜俯視攝影機跟著主角移動。 //
  if (!playerWalker) return; // 主角尚未建立時不更新攝影機。 //
  const target = playerWalker.character.group.position; // 取得主角目前所在的世界座標。 //
  const radius = cameraFollowOffset.length(); // 保持攝影機與主角之間的軌道半徑。 //
  const baseYaw = Math.atan2(cameraFollowOffset.x, cameraFollowOffset.z); // 取得斜俯視攝影機的預設水平角度。 //
  const basePitch = Math.atan2(cameraFollowOffset.y, Math.hypot(cameraFollowOffset.x, cameraFollowOffset.z)); // 取得斜俯視攝影機的預設仰角。 //
  const yaw = baseYaw + cameraOrbitYaw; // 將滑鼠水平旋轉量加到預設視角。 //
  const pitch = THREE.MathUtils.clamp(basePitch + cameraOrbitPitch, 0.3, 1.35); // 限制滑鼠上下旋轉的仰角範圍。 //
  const orbitOffset = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch) * radius, Math.sin(pitch) * radius, Math.cos(yaw) * Math.cos(pitch) * radius); // 由軌道角度計算主角周圍的攝影機位置。 //
  const desiredPosition = new THREE.Vector3(target.x, target.y, target.z).add(orbitOffset); // 將攝影機定位在以主角為中心的軌道上。 //
  const smoothing = 1 - Math.exp(-delta * 3.2); // 依影格時間計算穩定的平滑追蹤比例。 //
  camera.position.lerp(desiredPosition, smoothing); // 平滑移動攝影機而不瞬間跳位。 //
  camera.lookAt(target.x, target.y + 0.68, target.z); // 將相機旋轉中心固定在主角身上。 //
} // 結束攝影機平滑跟隨函式。 //
let zoomLevel = 1; // 保存相機與 p5 介面共同使用的縮放比例。 //
function setZoom(nextZoom) { // 更新場景鏡頭並保留操作介面原位。 //
  zoomLevel = THREE.MathUtils.clamp(nextZoom, 0.78, 1.48); // 將縮放比例限制在易操作範圍。 //
  camera.zoom = zoomLevel; // 同步更新正交相機的放大倍率。 //
  camera.updateProjectionMatrix(); // 套用新的相機投影矩陣。 //
  window.dispatchEvent(new CustomEvent('parkzoom', { detail: { zoom: zoomLevel } })); // 通知 p5 更新滑桿與比例文字。 //
} // 結束共同縮放函式。 //
function resizeScene() { // 依視窗比例調整正交相機與畫布尺寸。 //
  const aspect = window.innerWidth / window.innerHeight; // 取得目前視窗的寬高比。 //
  const halfHeight = Math.max(17, 22.5 / aspect); // 依地圖完整水平跨度計算直向畫面的取景留白。 //
  camera.left = -halfHeight * aspect; // 計算相機視錐左側邊界。 //
  camera.right = halfHeight * aspect; // 計算相機視錐右側邊界。 //
  camera.top = halfHeight; // 設定相機視錐上側邊界。 //
  camera.bottom = -halfHeight; // 設定相機視錐下側邊界。 //
  camera.updateProjectionMatrix(); // 套用新的相機視錐。 //
  renderer.setSize(window.innerWidth, window.innerHeight); // 將畫布調整為視窗大小。 //
} // 結束場景尺寸調整函式。 //
function createInterface(p) { // 使用 p5 建立繁體中文場景資訊與縮放控制。 //
  const root = p.createDiv(); // 建立 p5 介面的根元素。 //
  root.id('interface-root'); // 設定根元素識別名稱供 CSS 縮放使用。 //
  const identity = p.createDiv(); // 建立場景資訊面板。 //
  identity.addClass('panel identity'); // 套用左上資訊面板樣式。 //
  identity.parent(root); // 將資訊面板放入 p5 根元素。 //
  const eyebrow = p.createP('FLOATING PARK  /  TAMKANG'); // 建立場景編號與地點眉標。 //
  eyebrow.addClass('eyebrow'); // 套用小型英數標籤樣式。 //
  eyebrow.parent(identity); // 將眉標放入資訊面板。 //
  const title = p.createElement('h1', '浮島步道'); // 建立繁體中文場景標題。 //
  title.addClass('title'); // 套用主要標題樣式。 //
  title.parent(identity); // 將標題放入資訊面板。 //
  const subtitle = p.createP('方向鍵移動・點地前往・拖曳旋轉'); // 提示主角移動與鏡頭操作方式。 //
  subtitle.addClass('subtitle'); // 套用次要文字樣式。 //
  subtitle.parent(identity); // 將描述放入資訊面板。 //
  appearanceEditButton = p.createButton('角色設定'); // 建立進入公園後重新編輯造型的按鈕。 //
  appearanceEditButton.addClass('appearance-edit-button'); // 套用角色設定按鈕樣式。 //
  appearanceEditButton.attribute('aria-label', '編輯主角造型'); // 提供角色設定按鈕的無障礙名稱。 //
  appearanceEditButton.parent(identity); // 將角色設定按鈕放入左上資訊面板。 //
  appearanceEditButton.mousePressed(() => { // 點選角色設定按鈕時重新開啟造型面板。 //
    appearanceSetupOpen = true; // 暫停主角鍵盤行走並標記設定面板開啟。 //
    appearanceScrimElement.show(); // 顯示登入設定遮罩。 //
    appearancePanelElement.show(); // 顯示主角造型設定表單。 //
  }); // 結束重新開啟設定事件。 //
  const coordinates = p.createDiv(); // 建立底部座標資訊列。 //
  coordinates.addClass('coordinates'); // 套用等寬資訊列樣式。 //
  coordinates.parent(identity); // 將資訊列放入場景資訊面板。 //
  const location = p.createSpan('25°10′ N  121°27′ E'); // 建立場景座標標籤。 //
  location.parent(coordinates); // 將座標放在資訊列左側。 //
  const islandCount = p.createSpan('05 ISLANDS'); // 建立五座浮島數量標籤。 //
  islandCount.parent(coordinates); // 將平台數量放在資訊列右側。 //
  stampProgressElement = p.createP(`集章進度　0 / ${stampLocations.length}`); // 建立左上角的集章進度資訊。 //
  stampProgressElement.addClass('stamp-progress'); // 套用集章進度文字樣式。 //
  stampProgressElement.parent(identity); // 將集章進度放在左上資訊框內。 //
  stampInfoPanel = p.createDiv(); // 建立地點集章後的說明面板。 //
  stampInfoPanel.addClass('panel stamp-info-panel'); // 套用左下角地點說明樣式。 //
  stampInfoPanel.parent(root); // 將地點說明面板放進固定介面根節點。 //
  stampInfoTitle = p.createElement('h2', '地點介紹'); // 建立地點說明標題。 //
  stampInfoTitle.addClass('stamp-info-title'); // 套用地點標題樣式。 //
  stampInfoTitle.parent(stampInfoPanel); // 將標題放進地點說明面板。 //
  stampInfoDescription = p.createP(''); // 建立地點簡介內容文字。 //
  stampInfoDescription.addClass('stamp-info-description'); // 套用簡介內文樣式。 //
  stampInfoDescription.parent(stampInfoPanel); // 將簡介放進地點說明面板。 //
  stampInfoPanel.hide(); // 尚未蓋章時隱藏地點說明面板。 //
  const north = p.createDiv(); // 建立方位指示區塊。 //
  north.addClass('north-mark'); // 套用右上角方位樣式。 //
  north.parent(root); // 將方位指示放入根元素。 //
  const arrow = p.createDiv('↑'); // 建立朝北箭頭。 //
  arrow.addClass('north-arrow'); // 套用圓形箭頭樣式。 //
  arrow.parent(north); // 將箭頭放入方位指示區。 //
  const northLabel = p.createSpan('N'); // 建立北方英文字母標籤。 //
  northLabel.parent(north); // 將北方標籤放在箭頭下方。 //
  const controls = p.createDiv(); // 建立底部縮放控制面板。 //
  controls.addClass('panel zoom-panel'); // 套用縮放面板樣式。 //
  controls.parent(root); // 將縮放面板放入 p5 根元素。 //
  const heading = p.createDiv(); // 建立控制面板標題列。 //
  heading.addClass('zoom-heading'); // 套用標題列排版樣式。 //
  heading.parent(controls); // 將標題列放入控制面板。 //
  const label = p.createSpan('場景縮放'); // 建立繁體中文縮放標籤。 //
  label.addClass('zoom-label'); // 套用操作標籤樣式。 //
  label.parent(heading); // 將標籤放在標題列左側。 //
  const value = p.createSpan('100%'); // 建立目前縮放比例文字。 //
  value.addClass('zoom-value'); // 套用等寬比例文字樣式。 //
  value.parent(heading); // 將比例文字放在標題列右側。 //
  const row = p.createDiv(); // 建立放大縮小按鈕與滑桿列。 //
  row.addClass('zoom-row'); // 套用三欄控制列樣式。 //
  row.parent(controls); // 將控制列放入縮放面板。 //
  const zoomOut = p.createButton('− 縮小'); // 建立縮小場景按鈕。 //
  zoomOut.addClass('zoom-button'); // 套用縮小按鈕樣式。 //
  zoomOut.attribute('aria-label', '縮小場景'); // 提供按鈕的無障礙名稱。 //
  zoomOut.parent(row); // 將縮小按鈕放在控制列左側。 //
  const slider = p.createSlider(78, 148, 100, 1); // 建立 78% 到 148% 的連續縮放滑桿。 //
  slider.addClass('zoom-slider'); // 套用黃色滑桿樣式。 //
  slider.attribute('aria-label', '調整場景縮放比例'); // 提供滑桿的無障礙名稱。 //
  slider.parent(row); // 將滑桿放在控制列中央。 //
  const zoomIn = p.createButton('+ 放大'); // 建立放大場景按鈕。 //
  zoomIn.addClass('zoom-button'); // 套用放大按鈕樣式。 //
  zoomIn.attribute('aria-label', '放大場景'); // 提供按鈕的無障礙名稱。 //
  zoomIn.parent(row); // 將放大按鈕放在控制列右側。 //
  const hint = p.createDiv(); // 建立滑桿範圍提示列。 //
  hint.addClass('zoom-hint'); // 套用低調提示文字樣式。 //
  hint.parent(controls); // 將提示列放在縮放控制列下方。 //
  const minimum = p.createSpan('78%'); // 建立滑桿最小比例提示。 //
  minimum.parent(hint); // 將最小比例放在提示列左側。 //
  const maximum = p.createSpan('148%'); // 建立滑桿最大比例提示。 //
  maximum.parent(hint); // 將最大比例放在提示列右側。 //
  slider.input(() => { // 當使用者拖曳滑桿時即時更新場景。 //
    setZoom(Number(slider.value()) / 100); // 將滑桿百分比轉成相機縮放比例。 //
  }); // 結束滑桿輸入事件設定。 //
  zoomOut.mousePressed(() => { // 當使用者按下縮小按鈕時調整比例。 //
    setZoom(zoomLevel - 0.08); // 每次將場景縮小八個百分點。 //
  }); // 結束縮小按鈕事件設定。 //
  zoomIn.mousePressed(() => { // 當使用者按下放大按鈕時調整比例。 //
    setZoom(zoomLevel + 0.08); // 每次將場景放大八個百分點。 //
  }); // 結束放大按鈕事件設定。 //
  window.addEventListener('parkzoom', (event) => { // 接收相機比例變更事件以同步控制介面。 //
    slider.value(Math.round(event.detail.zoom * 100)); // 同步更新滑桿目前位置。 //
    value.html(`${Math.round(event.detail.zoom * 100)}%`); // 同步更新比例文字。 //
  }); // 結束縮放狀態同步事件。 //
  createAppearanceSetup(p, root); // 建立登入時的造型選擇表單與遮罩。 //
} // 結束 p5 操作介面建立函式。 //
function createAppearanceSetup(p, root) { // 使用 p5 DOM 色票建立進入公園前的角色設定面板。 //
  appearanceScrimElement = p.createDiv(); // 建立遮住場景操作的半透明背景。 //
  appearanceScrimElement.addClass('appearance-scrim'); // 套用登入設定遮罩樣式。 //
  appearanceScrimElement.parent(root); // 將遮罩放入 p5 介面根節點。 //
  appearancePanelElement = p.createDiv(); // 建立主角登入造型設定面板。 //
  appearancePanelElement.addClass('panel character-setup'); // 套用集中且清晰的角色設定面板樣式。 //
  appearancePanelElement.attribute('role', 'dialog'); // 標記設定面板為對話框。 //
  appearancePanelElement.attribute('aria-modal', 'true'); // 宣告進入場景前需要先完成設定。 //
  appearancePanelElement.parent(root); // 將設定面板放在遮罩上方。 //
  const eyebrow = p.createP('FLOATING PARK / YOUR AVATAR'); // 建立角色設定的英文小標。 //
  eyebrow.addClass('eyebrow'); // 套用與場景介面一致的眉標樣式。 //
  eyebrow.parent(appearancePanelElement); // 將眉標放入設定面板。 //
  const title = p.createElement('h2', '設定你的公仔'); // 建立進入公園前的設定標題。 //
  title.addClass('appearance-title'); // 套用設定標題樣式。 //
  title.parent(appearancePanelElement); // 將標題放入設定面板。 //
  const palettes = { shirtColor: shirtColors, pantsColor: pantsColors, hairColor: hairColors, hatColor: hatColors }; // 將每個造型選項對應到可選色票。 //
  const labels = { shirtColor: '上衣', pantsColor: '褲子', hairColor: '頭髮', hatColor: '帽子' }; // 定義各色票列的繁體中文名稱。 //
  for (const [key, palette] of Object.entries(palettes)) { // 依序建立四列可選顏色。 //
    const row = p.createDiv(); // 建立目前造型項目的橫向列。 //
    row.addClass('appearance-row'); // 套用色票列排版樣式。 //
    row.parent(appearancePanelElement); // 將色票列放進設定面板。 //
    const label = p.createSpan(labels[key]); // 建立目前顏色種類標籤。 //
    label.addClass('appearance-label'); // 套用選項名稱樣式。 //
    label.parent(row); // 將名稱放在色票列左側。 //
    const swatches = p.createDiv(); // 建立目前顏色種類的圓形色票群。 //
    swatches.addClass('appearance-swatches'); // 套用色票群排版樣式。 //
    swatches.parent(row); // 將色票群放在列右側。 //
    const buttons = []; // 保存本列色票以更新目前選取狀態。 //
    for (const color of palette) { // 為色票清單的每個顏色建立可點按色塊。 //
      const swatch = p.createButton(''); // 建立圓形顏色選擇按鈕。 //
      swatch.addClass('appearance-swatch'); // 套用圓形色票樣式。 //
      swatch.style('background-color', color); // 將色塊背景設為代表色。 //
      swatch.attribute('aria-label', `${labels[key]} ${color}`); // 提供色票的無障礙顏色名稱。 //
      swatch.attribute('title', `${labels[key]} ${color}`); // 將滑鼠提示設為色票名稱。 //
      swatch.parent(swatches); // 將色票按鈕放入目前色票群。 //
      buttons.push(swatch); // 保存色票按鈕供選取狀態更新。 //
      if (playerAppearance[key] === color) swatch.addClass('selected'); // 標記登入預設顏色。 //
      swatch.mousePressed(() => { // 點選色票時即時更新主角造型。 //
        playerAppearance[key] = color; // 保存新的造型顏色設定。 //
        applyPlayerAppearance(window.parkProtagonist, playerAppearance); // 將新顏色套用到目前主角模型。 //
        buttons.forEach((button) => button.removeClass('selected')); // 移除本列其他色票的選取框。 //
        swatch.addClass('selected'); // 突顯目前選取的色票。 //
      }); // 結束色票按鈕事件。 //
    } // 結束目前種類的色票建立。 //
  } // 結束四種顏色選項建立。 //
  const toggles = p.createDiv(); // 建立小狗與帽子的切換控制列。 //
  toggles.addClass('appearance-toggles'); // 套用二元設定排版樣式。 //
  toggles.parent(appearancePanelElement); // 將切換列放入登入設定面板。 //
  const dogToggle = p.createCheckbox('小狗跟隨', playerAppearance.dog); // 建立是否帶小狗同行的核取方塊。 //
  dogToggle.addClass('appearance-checkbox'); // 套用一致的核取方塊樣式。 //
  dogToggle.parent(toggles); // 將小狗選項放入切換控制列。 //
  dogToggle.changed(() => { // 小狗選項變更時即時更新主角跟隨犬。 //
    playerAppearance.dog = dogToggle.checked(); // 保存最新的小狗跟隨選項。 //
    applyPlayerAppearance(window.parkProtagonist, playerAppearance); // 即時建立或移除小狗。 //
  }); // 結束小狗選項事件。 //
  const hatToggle = p.createCheckbox('戴帽子', playerAppearance.hat); // 建立是否戴帽子的核取方塊。 //
  hatToggle.addClass('appearance-checkbox'); // 套用一致的核取方塊樣式。 //
  hatToggle.parent(toggles); // 將帽子選項放入切換控制列。 //
  hatToggle.changed(() => { // 帽子選項變更時即時更新角色頭部。 //
    playerAppearance.hat = hatToggle.checked(); // 保存最新的帽子顯示選項。 //
    applyPlayerAppearance(window.parkProtagonist, playerAppearance); // 即時顯示或隱藏帽子。 //
  }); // 結束帽子選項事件。 //
  const enterButton = p.createButton('開始散步'); // 建立開始進入浮島公園的主要按鈕。 //
  enterButton.addClass('appearance-enter-button'); // 套用醒目的開始按鈕樣式。 //
  enterButton.parent(appearancePanelElement); // 將開始按鈕放在設定面板底部。 //
  enterButton.mouseClicked(() => { // 完整點擊開始按鈕後進入可操作場景。 //
    appearanceSetupOpen = false; // 開啟方向鍵與場景點擊操作。 //
    appearanceScrimElement.hide(); // 收起登入設定遮罩。 //
    appearancePanelElement.hide(); // 收起登入造型設定面板。 //
  }); // 結束進入公園按鈕事件。 //
} // 結束 p5 登入造型設定表單。 //
buildScene(); // 建立完整的水上公園 3D 場景。 //
resizeScene(); // 依目前視窗大小設定初始相機與畫布。 //
setZoom(zoomLevel); // 初始化相機與介面的共同縮放比例。 //
const sceneClock = new THREE.Clock(); // 建立由 p5 主迴圈讀取的場景動畫時鐘。 //
new window.p5((p) => { // 啟動 p5 實例模式管理介面元件。 //
  p.setup = () => { // 設定 p5 介面的初始化流程。 //
    const canvas = p.createCanvas(window.innerWidth, window.innerHeight); // 建立透明互動畫布承載集章標籤。 //
    canvas.parent('scene'); // 將 p5 畫布疊放在 Three.js 場景上方。 //
    canvas.id('world-overlay'); // 設定畫布識別名稱供 CSS 疊層定位。 //
    p.pixelDensity(1); // 固定畫布像素密度以維持投影座標準確。 //
    createInterface(p); // 建立 p5 資訊面板與縮放控制。 //
    p.mousePressed = (event) => { // 以 p5 畫布接收地面或標籤的滑鼠點擊。 //
      if (event?.target !== canvas.elt) { scenePointerStart = null; return false; } // 忽略登入面板或縮放控制的按下事件。 //
      const selectedStamp = stampLocations.find((point) => point.labelBounds && p.mouseX >= point.labelBounds.left && p.mouseX <= point.labelBounds.right && p.mouseY >= point.labelBounds.top && p.mouseY <= point.labelBounds.bottom); // 優先判斷是否點選白色地點標籤。 //
      if (selectedStamp) { // 點選膠囊標籤時直接導航至集章圈。 //
        sendPlayerTo(selectedStamp, selectedStamp); // 將該集章地點設為角色目的地。 //
        return false; // 停止同一次點擊繼續穿透到地面。 //
      } // 結束標籤點擊判定。 //
      scenePointerStart = { x: p.mouseX, y: p.mouseY, lastX: p.mouseX, lastY: p.mouseY, dragged: false }; // 記錄地面按下位置以區分點擊與相機旋轉。 //
      return false; // 等待放開滑鼠後再決定是移動角色或旋轉鏡頭。 //
    }; // 結束 p5 滑鼠按下處理。 //
    p.mouseDragged = () => { // 拖曳場景時以主角為中心旋轉攝影機。 //
      if (!scenePointerStart) return false; // 沒有在場景按下滑鼠時略過拖曳。 //
      const deltaX = p.mouseX - scenePointerStart.lastX; // 計算滑鼠水平拖曳距離。 //
      const deltaY = p.mouseY - scenePointerStart.lastY; // 計算滑鼠垂直拖曳距離。 //
      if (Math.hypot(p.mouseX - scenePointerStart.x, p.mouseY - scenePointerStart.y) > 4) scenePointerStart.dragged = true; // 超過四像素就判定為鏡頭拖曳。 //
      cameraOrbitYaw -= deltaX * 0.006; // 依水平拖曳旋轉整個場景視角。 //
      cameraOrbitPitch = THREE.MathUtils.clamp(cameraOrbitPitch + deltaY * 0.004, -0.75, 0.8); // 依垂直拖曳調整相機俯仰角。 //
      scenePointerStart.lastX = p.mouseX; // 更新下一影格水平拖曳的起點。 //
      scenePointerStart.lastY = p.mouseY; // 更新下一影格垂直拖曳的起點。 //
      return false; // 阻止拖曳選取畫面文字。 //
    }; // 結束 p5 滑鼠拖曳處理。 //
    p.mouseReleased = (event) => { // 放開滑鼠時完成短按地面移動或結束鏡頭旋轉。 //
      if (event?.target !== canvas.elt) { scenePointerStart = null; return false; } // 忽略造型表單與介面控制的放開事件。 //
      if (!scenePointerStart) return false; // 沒有有效場景按下狀態時不處理。 //
      const wasDrag = scenePointerStart.dragged; // 保存目前手勢是否已旋轉相機。 //
      scenePointerStart = null; // 清除滑鼠按下與拖曳狀態。 //
      if (wasDrag) return false; // 拖曳結束時不設定角色地面目的地。 //
      const pointer = new THREE.Vector2((p.mouseX / p.width) * 2 - 1, -(p.mouseY / p.height) * 2 + 1); // 將 p5 畫布座標轉成 Raycaster 標準座標。 //
      raycaster.setFromCamera(pointer, camera); // 從目前攝影機對準滑鼠點建立射線。 //
      const destination = raycaster.ray.intersectPlane(groundPlane, new THREE.Vector3()); // 將射線投影到平台高度的地面平面。 //
      if (destination) sendPlayerTo({ x: destination.x, z: destination.z }); // 點到平台或橋時讓主角走向地面位置。 //
      return false; // 避免 p5 預設滑鼠事件影響頁面。 //
    }; // 結束 p5 滑鼠放開處理。 //
  }; // 結束 p5 初始化設定。 //
  p.draw = () => { // 以 p5 draw 作為場景的主要逐影格迴圈。 //
    p.clear(); // 清除上一影格的 p5 標籤但保留透明背景。 //
    const delta = Math.min(sceneClock.getDelta(), 0.05); // 限制單影格時間避免切回分頁時瞬間位移。 //
    const elapsed = sceneClock.elapsedTime; // 取得場景啟動後的累積時間。 //
    walkers.forEach((walker) => moveWalker(walker, delta, elapsed)); // 更新主角、NPC、小狗與自行車的位置動畫。 //
    wavingCharacters.forEach((character) => animateWave(character, elapsed)); // 每影格更新固定房仲的持續揮手動作。 //
    updateCameraFollow(delta); // 以平滑方式將鏡頭跟到主角目前位置。 //
    camera.updateMatrixWorld(true); // 更新鏡頭矩陣供標籤投影與 Raycaster 使用。 //
    renderer.render(scene, camera); // 使用正交相機渲染五島公園場景。 //
    drawStampLabels(p); // 在 3D 集章點上方繪製 p5 白色膠囊標籤。 //
    drawRealtorBubble(p); // 主角找到房仲後顯示歡迎對話泡泡。 //
    drawVillageChiefBubble(p); // 主角找到里長伯後顯示鄉村歡迎泡泡。 //
  }; // 結束 p5 主繪圖迴圈。 //
  p.windowResized = () => { // 在視窗尺寸改變時同步調整兩張畫布。 //
    p.resizeCanvas(window.innerWidth, window.innerHeight); // 更新 p5 標籤畫布尺寸。 //
    resizeScene(); // 更新 Three.js 畫布與正交攝影機。 //
  }; // 結束 p5 視窗尺寸事件。 //
}); // 結束 p5 實例建立。 //
window.addEventListener('keydown', (event) => { // 收集主角的方向鍵或 WASD 移動輸入。 //
  if (appearanceSetupOpen) return; // 登入造型面板開啟時暫停主角鍵盤行走。 //
  if (event.target instanceof HTMLElement && ['INPUT', 'BUTTON'].includes(event.target.tagName)) return; // 避免操作縮放介面時攔截控制元件按鍵。 //
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(event.key)) { // 只接受四方向移動按鍵。 //
    pressedKeys.add(event.key); // 記錄目前按住的移動按鍵。 //
    if (event.key.startsWith('Arrow')) event.preventDefault(); // 避免使用方向鍵時捲動整個頁面。 //
  } // 結束移動按鍵判斷。 //
}); // 結束按鍵按下事件。 //
window.addEventListener('keyup', (event) => pressedKeys.delete(event.key)); // 在按鍵放開時停止對應方向的移動。 //
window.addEventListener('blur', () => pressedKeys.clear()); // 切換視窗時清除按鍵避免角色持續行走。 //
