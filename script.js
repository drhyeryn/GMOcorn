// 게임 상태 변수
let gameState = {
    money: 0,
    seeds: 10,
    seedPrice: 100,
    cornLevel: 1, // 옥수수 레벨
    plots: [],
    farmer: {
        x: 0,
        y: 0,
        speed: 10 // 농부 이동 속도
    },
    items: {
        wateringCan: false,  // 물뿌리개 보유 여부
        fertilizer: false,   // 비료 보유 여부
        sprinkler: false     // 스프링클러 보유 여부
    },
    gmoTimer: null, // 유전자조작 옥수수 타이머
    gmoSpreadTimer: null // 유전자조작 옥수수 번식 타이머
};

// 게임 설정
const GROWTH_STAGES = {
    EMPTY: 'empty',
    SEED: 'seed',
    GROWING: 'growing',
    READY: 'ready',
    GMO: 'gmo' // 유전자조작 옥수수 상태
};

const GROWTH_TIMES = {
    SEED_TO_GROWING: 3000, // 3초
    GROWING_TO_READY: 5000  // 5초
};

const CORN_VALUE = 300; // 기본 옥수수 판매 가격
const SEED_PRICE_INCREASE = 100; // 씨앗 구매 시 가격 증가량

// 유전자조작 옥수수 관련 상수
const GMO_CORN = {
    APPEARANCE_INTERVAL: 10000, // 10초마다 등장 확률 체크
    APPEARANCE_CHANCE: 0.3, // 30% 확률로 등장
    CLICKS_TO_REMOVE: 10, // 제거하기 위한 클릭 횟수
    WITHER_TIME: 5000, // 5초 후 주변 작물 시들게 함
    SPREAD_INTERVAL: 10000, // 10초마다 번식
    SPREAD_RADIUS: 1 // 번식 반경 (인접 밭)
};

// 옥수수 업그레이드 관련 상수
const CORN_UPGRADE = {
    PRICE_MULTIPLIER: 1.5, // 옥수수 가격 증가 배수
    UPGRADE_COST: 100, // 업그레이드 기본 비용
    PRICE_INCREASE: 300 // 업그레이드 가격 증가량
};

// 돈 나무 관련 상수
const MONEY_TREE = {
    BASE_GROWTH_TIME: 60000,  // 기본 성장 시간: 1분(60초)
    GROWTH_STAGES: 20,        // 성장 단계 수
    MONEY_AMOUNT: 10000000,        // 돈 나무에서 얻는 금액
    CURRENT_STAGE: 0,         // 현재 성장 단계
    GROWTH_TIME_MULTIPLIER: 1 // 성장 시간 증가 배수
};

// 아이템 관련 상수
const ITEMS = {
    WATERING_CAN: {
        PRICE: 1000,                // 물뿌리개 가격
        MIN_MULTIPLIER: 2,          // 최소 성장 속도 배수
        MAX_MULTIPLIER: 5,          // 최대 성장 속도 배수
        EFFECT_DURATION: 120000     // 효과 지속 시간 (2분)
    },
    FERTILIZER: {
        PRICE: 10000,               // 비료 가격
        MONEY_MULTIPLIER: 2,        // 수확 금액 배수
        TREE_GROWTH_STAGES: 1       // 나무 성장 단계 증가
    },
    SPRINKLER: {
        PRICE: 5000,                // 스프링클러 가격
        MIN_MULTIPLIER: 2,          // 최소 성장 속도 배수
        MAX_MULTIPLIER: 5,          // 최대 성장 속도 배수
        EFFECT_DURATION: 900000,    // 효과 지속 시간 (15분)
        AUTO_WATER_INTERVAL: 10000  // 자동 물주기 간격 (10초)
    }
};

// DOM 요소
const moneyDisplay = document.getElementById('money');
const seedsDisplay = document.getElementById('seeds');
const seedPriceDisplay = document.getElementById('seed-price');
const farmContainer = document.getElementById('farm-container');
const buyButton = document.getElementById('buy-seed');
const harvestAllButton = document.getElementById('harvest-all');
const upgradeCornButton = document.getElementById('upgrade-corn');
const buyWateringCanButton = document.getElementById('buy-watering-can');
const buyFertilizerButton = document.getElementById('buy-fertilizer');
const buySprinklerButton = document.getElementById('buy-sprinkler');
const farmer = document.getElementById('farmer');

// 아이템 상태 표시 요소 생성
const itemStatusContainer = document.createElement('div');
itemStatusContainer.className = 'item-status';
document.querySelector('.resources').appendChild(itemStatusContainer);

// 아이템 상태 표시 함수
function updateItemStatus() {
    itemStatusContainer.innerHTML = '';
    
    if (gameState.items.wateringCan) {
        const wateringCanStatus = document.createElement('div');
        wateringCanStatus.className = 'item-icon watering-can';
        wateringCanStatus.title = '물뿌리개: 작물 성장 속도 2배';
        itemStatusContainer.appendChild(wateringCanStatus);
    }
    
    if (gameState.items.fertilizer) {
        const fertilizerStatus = document.createElement('div');
        fertilizerStatus.className = 'item-icon fertilizer';
        fertilizerStatus.title = '비료: 수확 금액 2배';
        itemStatusContainer.appendChild(fertilizerStatus);
    }
    
    if (gameState.items.sprinkler) {
        const sprinklerStatus = document.createElement('div');
        sprinklerStatus.className = 'item-icon sprinkler';
        sprinklerStatus.title = '스프링클러: 자동 물주기';
        itemStatusContainer.appendChild(sprinklerStatus);
    }
}

// 게임 초기화
function initGame() {
    // 밭 생성 (6x3 그리드) - 5x3 옥수수 밭 + 돈 나무 공간
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 6; col++) {
            // 마지막 열은 돈 나무 공간
            const isMoneyTree = col === 5 && row === 1;
            
            const plot = {
                id: row * 6 + col,
                row: row,
                col: col,
                state: GROWTH_STAGES.EMPTY,
                element: null,
                cropElement: null,
                growthTimer: null,
                isMoneyTree: isMoneyTree
            };
            
            gameState.plots.push(plot);
            
            // 밭 요소 생성
            const plotElement = document.createElement('div');
            
            // 마지막 열은 돈 나무 공간
            if (col === 5) {
                plotElement.className = 'plot money-tree-plot';
                if (row === 1) { // 중간 행에만 돈 나무 심기
                    plotElement.classList.add('money-tree-growing');
                    
                    // 성장 단계 표시 요소 추가
                    const growthStageElement = document.createElement('div');
                    growthStageElement.className = 'growth-stage';
                    growthStageElement.textContent = `성장 중 (1/${MONEY_TREE.GROWTH_STAGES})`;
                    plotElement.appendChild(growthStageElement);
                    plot.growthStageElement = growthStageElement;
                    
                    // 돈 나무 성장 시작
                    startMoneyTreeGrowth(plot);
                } else {
                    plotElement.style.visibility = 'hidden'; // 다른 행은 숨김
                }
            } else {
                plotElement.className = 'plot';
            }
            
            plotElement.dataset.id = plot.id;
            plotElement.addEventListener('click', () => handlePlotClick(plot));
            
            farmContainer.appendChild(plotElement);
            plot.element = plotElement;
        }
    }
    
    // 이벤트 리스너 설정
    buyButton.addEventListener('click', buySeed);
    harvestAllButton.addEventListener('click', harvestAll);
    upgradeCornButton.addEventListener('click', upgradeCorn);
    buyWateringCanButton.addEventListener('click', buyWateringCan);
    buyFertilizerButton.addEventListener('click', buyFertilizer);
    buySprinklerButton.addEventListener('click', buySprinkler);
    
    // 유전자조작 옥수수 타이머 시작
    startGMOCornTimer();
    
    // 키보드 이벤트 리스너 설정
    document.addEventListener('keydown', handleKeyPress);
    
    // 초기 상태 업데이트
    updateDisplay();
    updateItemStatus();
    
    // 농부 초기 위치 설정
    farmer.style.left = '50%';
    farmer.style.top = '50%';
    gameState.farmer.x = farmContainer.offsetWidth / 2 - 16;
    gameState.farmer.y = farmContainer.offsetHeight / 2 - 24;
}

// 화면 업데이트
function updateDisplay() {
    moneyDisplay.textContent = gameState.money;
    seedsDisplay.textContent = gameState.seeds;
    seedPriceDisplay.textContent = gameState.seedPrice;
}

// 밭 클릭 처리
function handlePlotClick(plot) {
    // 농부 이동
    moveFarmerToPlot(plot);
    
    // 돈 나무인 경우
    if (plot.isMoneyTree) {
        handleMoneyTreeClick(plot);
        return;
    }
    
    // 일반 밭 상태에 따라 처리
    if (plot.state === GROWTH_STAGES.EMPTY && gameState.seeds > 0) {
        // 씨앗 심기
        plantSeed(plot);
    } else if (plot.state === GROWTH_STAGES.READY) {
        // 작물 수확
        harvestCrop(plot);
    }
}

// 돈 나무 성장 시작
function startMoneyTreeGrowth(plot) {
    // 현재 성장 단계 초기화
    MONEY_TREE.CURRENT_STAGE = 1;
    
    // 성장 함수 정의
    function growMoneyTree() {
        // 성장 단계 업데이트
        MONEY_TREE.CURRENT_STAGE++;
        
        // 성장 단계 표시 업데이트
        if (plot.growthStageElement) {
            if (MONEY_TREE.CURRENT_STAGE < MONEY_TREE.GROWTH_STAGES) {
                plot.growthStageElement.textContent = `성장 중 (${MONEY_TREE.CURRENT_STAGE}/${MONEY_TREE.GROWTH_STAGES})`;
                
                // 다음 단계 성장 시간 계산 (단계마다 1분씩 증가)
                const nextGrowthTime = MONEY_TREE.BASE_GROWTH_TIME * MONEY_TREE.CURRENT_STAGE;
                
                // 아이템 효과 적용 (물뿌리개 또는 스프링클러)
                let finalGrowthTime = nextGrowthTime;
                if (plot.activeGrowthMultiplier && plot.activeGrowthMultiplier > 1) {
                    finalGrowthTime = nextGrowthTime / plot.activeGrowthMultiplier;
                }
                
                // 다음 단계 성장 예약
                plot.growthTimer = setTimeout(growMoneyTree, finalGrowthTime);
                
                // 남은 시간 표시 (분:초 형식)
                const minutes = Math.floor(finalGrowthTime / 60000);
                const seconds = Math.floor((finalGrowthTime % 60000) / 1000);
                plot.growthStageElement.textContent = `성장 중 (${MONEY_TREE.CURRENT_STAGE}/${MONEY_TREE.GROWTH_STAGES}) - ${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
                
                // 남은 시간 업데이트 타이머
                if (plot.timeUpdateTimer) {
                    clearInterval(plot.timeUpdateTimer);
                }
                
                const startTime = Date.now();
                plot.timeUpdateTimer = setInterval(() => {
                    const elapsedTime = Date.now() - startTime;
                    const remainingTime = finalGrowthTime - elapsedTime;
                    
                    if (remainingTime <= 0) {
                        clearInterval(plot.timeUpdateTimer);
                        return;
                    }
                    
                    const remainingMinutes = Math.floor(remainingTime / 60000);
                    const remainingSeconds = Math.floor((remainingTime % 60000) / 1000);
                    plot.growthStageElement.textContent = `성장 중 (${MONEY_TREE.CURRENT_STAGE}/${MONEY_TREE.GROWTH_STAGES}) - ${remainingMinutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
                }, 1000);
            } else {
                // 최종 성장 단계 도달
                plot.element.classList.remove('money-tree-growing');
                plot.element.classList.add('money-tree-ready');
                plot.growthStageElement.textContent = '수확 가능!';
                plot.growthStageElement.classList.add('ready-text');
                
                // 타이머 정리
                if (plot.timeUpdateTimer) {
                    clearInterval(plot.timeUpdateTimer);
                    plot.timeUpdateTimer = null;
                }
                
                // 수확 가능 메시지 표시
                const harvestMessage = document.createElement('div');
                harvestMessage.className = 'harvest-message';
                harvestMessage.textContent = '수확 가능!';
                plot.element.appendChild(harvestMessage);
            }
        }
    }
    
    // 첫 번째 성장 시간 계산
    const firstGrowthTime = MONEY_TREE.BASE_GROWTH_TIME;
    
    // 아이템 효과 적용 (물뿌리개 또는 스프링클러)
    let finalFirstGrowthTime = firstGrowthTime;
    if (plot.activeGrowthMultiplier && plot.activeGrowthMultiplier > 1) {
        finalFirstGrowthTime = firstGrowthTime / plot.activeGrowthMultiplier;
    }
    
    // 첫 번째 성장 시작
    plot.growthTimer = setTimeout(growMoneyTree, finalFirstGrowthTime);
    
    // 남은 시간 표시 (분:초 형식)
    const minutes = Math.floor(finalFirstGrowthTime / 60000);
    const seconds = Math.floor((finalFirstGrowthTime % 60000) / 1000);
    plot.growthStageElement.textContent = `성장 중 (${MONEY_TREE.CURRENT_STAGE}/${MONEY_TREE.GROWTH_STAGES}) - ${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    
    // 남은 시간 업데이트 타이머
    if (plot.timeUpdateTimer) {
        clearInterval(plot.timeUpdateTimer);
    }
    
    const startTime = Date.now();
    plot.timeUpdateTimer = setInterval(() => {
        const elapsedTime = Date.now() - startTime;
        const remainingTime = finalFirstGrowthTime - elapsedTime;
        
        if (remainingTime <= 0) {
            clearInterval(plot.timeUpdateTimer);
            return;
        }
        
        const remainingMinutes = Math.floor(remainingTime / 60000);
        const remainingSeconds = Math.floor((remainingTime % 60000) / 1000);
        plot.growthStageElement.textContent = `성장 중 (${MONEY_TREE.CURRENT_STAGE}/${MONEY_TREE.GROWTH_STAGES}) - ${remainingMinutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
    }, 1000);
}

// 게임 클리어 처리
function gameClear() {
    // 모든 타이머 정리
    if (gameState.gmoTimer) {
        clearInterval(gameState.gmoTimer);
        gameState.gmoTimer = null;
    }
    
    if (gameState.gmoSpreadTimer) {
        clearInterval(gameState.gmoSpreadTimer);
        gameState.gmoSpreadTimer = null;
    }
    
    gameState.plots.forEach(plot => {
        if (plot.growthTimer) {
            clearTimeout(plot.growthTimer);
            plot.growthTimer = null;
        }
        
        if (plot.timeUpdateTimer) {
            clearInterval(plot.timeUpdateTimer);
            plot.timeUpdateTimer = null;
        }
        
        if (plot.gmoWitherTimer) {
            clearTimeout(plot.gmoWitherTimer);
            plot.gmoWitherTimer = null;
        }
    });
    
    // 게임 클리어 메시지 생성
    const clearContainer = document.createElement('div');
    clearContainer.className = 'game-clear-container';
    clearContainer.style.position = 'fixed';
    clearContainer.style.top = '0';
    clearContainer.style.left = '0';
    clearContainer.style.width = '100%';
    clearContainer.style.height = '100%';
    clearContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
    clearContainer.style.display = 'flex';
    clearContainer.style.flexDirection = 'column';
    clearContainer.style.justifyContent = 'center';
    clearContainer.style.alignItems = 'center';
    clearContainer.style.zIndex = '1000';
    
    const clearTitle = document.createElement('h1');
    clearTitle.textContent = '클리어!';
    clearTitle.style.color = 'gold';
    clearTitle.style.fontSize = '48px';
    clearTitle.style.marginBottom = '20px';
    clearTitle.style.textShadow = '0 0 10px rgba(255, 215, 0, 0.7)';
    
    const clearMessage = document.createElement('p');
    clearMessage.textContent = `얻은 돈으로 GMO를 전부 제거했습니다!`;
    clearMessage.style.color = 'white';
    clearMessage.style.fontSize = '24px';
    clearMessage.style.marginBottom = '30px';
    
    const statsTitle = document.createElement('h2');
    statsTitle.textContent = '게임 통계';
    statsTitle.style.color = 'white';
    statsTitle.style.fontSize = '28px';
    statsTitle.style.marginBottom = '10px';
    
    const statsMessage = document.createElement('p');
    statsMessage.innerHTML = `총 보유 금액: ${gameState.money.toLocaleString()}원<br>옥수수 레벨: ${gameState.cornLevel}<br>보유 씨앗: ${gameState.seeds}개`;
    statsMessage.style.color = 'white';
    statsMessage.style.fontSize = '20px';
    statsMessage.style.marginBottom = '30px';
    statsMessage.style.textAlign = 'center';
    
    const restartButton = document.createElement('button');
    restartButton.textContent = '다시 시작';
    restartButton.style.padding = '10px 20px';
    restartButton.style.fontSize = '20px';
    restartButton.style.backgroundColor = 'gold';
    restartButton.style.color = 'black';
    restartButton.style.border = 'none';
    restartButton.style.borderRadius = '5px';
    restartButton.style.cursor = 'pointer';
    restartButton.style.transition = 'all 0.3s';
    
    restartButton.addEventListener('mouseover', () => {
        restartButton.style.backgroundColor = '#FFD700';
        restartButton.style.transform = 'scale(1.1)';
    });
    
    restartButton.addEventListener('mouseout', () => {
        restartButton.style.backgroundColor = 'gold';
        restartButton.style.transform = 'scale(1)';
    });
    
    restartButton.addEventListener('click', () => {
        location.reload(); // 페이지 새로고침으로 게임 재시작
    });
    
    clearContainer.appendChild(clearTitle);
    clearContainer.appendChild(clearMessage);
    clearContainer.appendChild(statsTitle);
    clearContainer.appendChild(statsMessage);
    clearContainer.appendChild(restartButton);
    
    document.body.appendChild(clearContainer);
    
    // 축하 효과 애니메이션 (색종이)
    for (let i = 0; i < 100; i++) {
        createConfetti();
    }
}

// 색종이 효과 생성
function createConfetti() {
    const colors = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#03a9f4', '#00bcd4', '#009688', '#4CAF50', '#8BC34A', '#CDDC39', '#FFEB3B', '#FFC107', '#FF9800', '#FF5722'];
    const confetti = document.createElement('div');
    confetti.style.position = 'fixed';
    confetti.style.width = '10px';
    confetti.style.height = '10px';
    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    confetti.style.top = '-10px';
    confetti.style.left = Math.random() * 100 + 'vw';
    confetti.style.zIndex = '1001';
    confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
    confetti.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
    
    document.body.appendChild(confetti);
    
    const animationDuration = Math.random() * 3 + 2; // 2-5초
    
    confetti.animate([
        { transform: 'translateY(0) rotate(0)', opacity: 1 },
        { transform: `translateY(${window.innerHeight}px) rotate(${Math.random() * 360}deg)`, opacity: 0 }
    ], {
        duration: animationDuration * 1000,
        easing: 'cubic-bezier(0.1, 0.8, 0.2, 1)'
    }).onfinish = () => {
        confetti.remove();
    };
}

// 돈 나무 클릭 처리
function handleMoneyTreeClick(plot) {
    const plotElement = plot.element;
    
    // 돈 나무가 수확 가능한 경우
    if (plotElement.classList.contains('money-tree-ready')) {
        // 돈 증가
        gameState.money += MONEY_TREE.MONEY_AMOUNT;
        updateDisplay();
        
        // 수확 효과
        const harvestEffect = document.createElement('div');
        harvestEffect.className = 'harvest-effect';
        harvestEffect.textContent = `+${MONEY_TREE.MONEY_AMOUNT}`;
        harvestEffect.style.position = 'absolute';
        harvestEffect.style.left = '50%';
        harvestEffect.style.top = '50%';
        harvestEffect.style.transform = 'translate(-50%, -50%)';
        harvestEffect.style.color = 'gold';
        harvestEffect.style.fontWeight = 'bold';
        harvestEffect.style.fontSize = '20px';
        harvestEffect.style.zIndex = '100';
        harvestEffect.style.pointerEvents = 'none';
        harvestEffect.style.animation = 'float-up 1s forwards';
        
        plotElement.appendChild(harvestEffect);
        
        // 1초 후 효과 제거 및 게임 클리어
        setTimeout(() => {
            harvestEffect.remove();
            // 게임 클리어 처리
            gameClear();
        }, 1000);
    }
}

// 농부를 밭으로 이동
function moveFarmerToPlot(plot) {
    // 밭 요소의 위치 계산
    const rect = plot.element.getBoundingClientRect();
    const farmRect = farmContainer.getBoundingClientRect();
    
    // 농부의 위치 설정 (밭 중앙)
    const x = rect.left - farmRect.left + rect.width / 2 - 16; // 농부 너비의 절반
    const y = rect.top - farmRect.top + rect.height / 2 - 24; // 농부 높이의 절반
    
    farmer.style.left = `${x}px`;
    farmer.style.top = `${y}px`;
    
    gameState.farmer.x = x;
    gameState.farmer.y = y;
}

// 키보드로 농부 이동
function handleKeyPress(e) {
    const speed = gameState.farmer.speed;
    let x = gameState.farmer.x;
    let y = gameState.farmer.y;
    
    // 방향키에 따라 위치 변경
    switch(e.key) {
        case 'ArrowUp':
            y -= speed;
            break;
        case 'ArrowDown':
            y += speed;
            break;
        case 'ArrowLeft':
            x -= speed;
            break;
        case 'ArrowRight':
            x += speed;
            break;
        default:
            return; // 다른 키는 무시
    }
    
    // 게임 영역 경계 확인
    const farmRect = farmContainer.getBoundingClientRect();
    const farmerWidth = 32;
    const farmerHeight = 48;
    
    // 경계 체크
    if (x < 0) x = 0;
    if (y < 0) y = 0;
    if (x > farmRect.width - farmerWidth) x = farmRect.width - farmerWidth;
    if (y > farmRect.height - farmerHeight) y = farmRect.height - farmerHeight;
    
    // 농부 위치 업데이트
    farmer.style.left = `${x}px`;
    farmer.style.top = `${y}px`;
    
    gameState.farmer.x = x;
    gameState.farmer.y = y;
    
    // 가장 가까운 밭 찾기
    findNearestPlot();
}

// 가장 가까운 밭 찾기
function findNearestPlot() {
    const farmerX = gameState.farmer.x + 16; // 농부 중앙 X
    const farmerY = gameState.farmer.y + 24; // 농부 중앙 Y
    
    let nearestPlot = null;
    let minDistance = Infinity;
    
    // 모든 밭을 확인하여 가장 가까운 밭 찾기
    gameState.plots.forEach(plot => {
        // 숨겨진 돈 나무 공간은 건너뛰기
        if (plot.element.style.visibility === 'hidden') {
            return;
        }
        
        const rect = plot.element.getBoundingClientRect();
        const farmRect = farmContainer.getBoundingClientRect();
        
        const plotX = rect.left - farmRect.left + rect.width / 2;
        const plotY = rect.top - farmRect.top + rect.height / 2;
        
        const distance = Math.sqrt(
            Math.pow(farmerX - plotX, 2) + 
            Math.pow(farmerY - plotY, 2)
        );
        
        if (distance < minDistance) {
            minDistance = distance;
            nearestPlot = plot;
        }
    });
    
    // 가까운 거리에 있으면 상호작용
    if (minDistance < 40) {
        if (nearestPlot.isMoneyTree) {
            handleMoneyTreeClick(nearestPlot);
        } else if (nearestPlot.state === GROWTH_STAGES.EMPTY && gameState.seeds > 0) {
            plantSeed(nearestPlot);
        } else if (nearestPlot.state === GROWTH_STAGES.READY) {
            harvestCrop(nearestPlot);
        }
    }
}

// 씨앗 심기
function plantSeed(plot) {
    if (gameState.seeds <= 0) return;
    
    // 씨앗 소비
    gameState.seeds--;
    updateDisplay();
    
    // 밭 상태 변경
    plot.state = GROWTH_STAGES.SEED;
    plot.element.classList.add('planted');
    
    // 작물 요소 생성
    const cropElement = document.createElement('div');
    cropElement.className = 'crop seed';
    plot.element.appendChild(cropElement);
    plot.cropElement = cropElement;
    
    // 성장 단계 표시 요소
    const growthStageElement = document.createElement('div');
    growthStageElement.className = 'growth-stage';
    growthStageElement.textContent = '씨앗';
    plot.element.appendChild(growthStageElement);
    plot.growthStageElement = growthStageElement;
    
    // 물뿌리개 효과 적용 (성장 속도 2배)
    const seedToGrowingTime = gameState.items.wateringCan ? 
        GROWTH_TIMES.SEED_TO_GROWING / ITEMS.WATERING_CAN.GROWTH_MULTIPLIER : 
        GROWTH_TIMES.SEED_TO_GROWING;
    
    const growingToReadyTime = gameState.items.wateringCan ? 
        GROWTH_TIMES.GROWING_TO_READY / ITEMS.WATERING_CAN.GROWTH_MULTIPLIER : 
        GROWTH_TIMES.GROWING_TO_READY;
    
    // 물뿌리개 효과 표시
    if (gameState.items.wateringCan) {
        const waterEffect = document.createElement('div');
        waterEffect.className = 'water-drop';
        plot.element.appendChild(waterEffect);
        
        // 1초 후 효과 제거
        setTimeout(() => {
            waterEffect.remove();
        }, 1000);
    }
    
    // 성장 타이머 설정
    plot.growthTimer = setTimeout(() => {
        // 씨앗 -> 성장 중
        plot.state = GROWTH_STAGES.GROWING;
        plot.cropElement.className = 'crop growing';
        plot.growthStageElement.textContent = '성장 중';
        
        // 성장 중 -> 수확 가능
        plot.growthTimer = setTimeout(() => {
            plot.state = GROWTH_STAGES.READY;
            plot.cropElement.className = 'crop ready';
            plot.element.classList.add('ready');
            
            // 수확 가능 메시지 표시
            plot.growthStageElement.textContent = '수확 가능!';
            plot.growthStageElement.classList.add('ready-text');
        }, growingToReadyTime);
        
    }, seedToGrowingTime);
}

// 작물 수확
function harvestCrop(plot) {
    if (plot.state !== GROWTH_STAGES.READY) return;
    
    // 옥수수 레벨에 따른 가격 계산
    const baseCornValue = CORN_VALUE * Math.pow(CORN_UPGRADE.PRICE_MULTIPLIER, gameState.cornLevel - 1);
    
    // 비료 효과 적용 (수확 금액 2배)
    const harvestValue = gameState.items.fertilizer ? 
        baseCornValue * ITEMS.FERTILIZER.MONEY_MULTIPLIER : 
        baseCornValue;
    
    // 돈 증가
    gameState.money += harvestValue;
    updateDisplay();
    
    // 수확 효과 (간단한 애니메이션)
    const harvestEffect = document.createElement('div');
    harvestEffect.className = 'harvest-effect';
    harvestEffect.textContent = `+${Math.floor(harvestValue)}`;
    harvestEffect.style.position = 'absolute';
    harvestEffect.style.left = '50%';
    harvestEffect.style.top = '50%';
    harvestEffect.style.transform = 'translate(-50%, -50%)';
    harvestEffect.style.color = 'gold';
    harvestEffect.style.fontWeight = 'bold';
    harvestEffect.style.fontSize = '20px';
    harvestEffect.style.zIndex = '100';
    harvestEffect.style.pointerEvents = 'none';
    harvestEffect.style.animation = 'float-up 1s forwards';
    
    // 비료 효과 표시
    if (gameState.items.fertilizer) {
        harvestEffect.classList.add('fertilized');
    }
    
    plot.element.appendChild(harvestEffect);
    
    // 1초 후 효과 제거
    setTimeout(() => {
        harvestEffect.remove();
    }, 1000);
    
    // 밭 초기화
    resetPlot(plot);
}

// 밭 초기화
function resetPlot(plot) {
    // 타이머 정리
    if (plot.growthTimer) {
        clearTimeout(plot.growthTimer);
        plot.growthTimer = null;
    }
    
    // 작물 요소 제거
    if (plot.cropElement) {
        plot.cropElement.remove();
        plot.cropElement = null;
    }
    
    // 성장 단계 표시 요소 제거
    if (plot.growthStageElement) {
        plot.growthStageElement.remove();
        plot.growthStageElement = null;
    }
    
    // 밭 상태 초기화
    plot.state = GROWTH_STAGES.EMPTY;
    plot.element.classList.remove('planted', 'ready');
}

// 씨앗 구매
function buySeed() {
    if (gameState.money >= gameState.seedPrice) {
        // 씨앗 구매
        gameState.money -= gameState.seedPrice;
        gameState.seeds++;
        
        // 씨앗 가격 증가
        gameState.seedPrice += SEED_PRICE_INCREASE;
        
        // 화면 업데이트
        updateDisplay();
    } else {
        // 돈이 부족할 경우 알림
        alert('돈이 부족합니다!');
    }
}

// 모든 작물 수확
function harvestAll() {
    let harvestedCount = 0;
    
    // 모든 밭을 확인하여 수확 가능한 작물 수확
    gameState.plots.forEach(plot => {
        if (plot.state === GROWTH_STAGES.READY) {
            harvestCrop(plot);
            harvestedCount++;
        }
    });
    
    if (harvestedCount === 0) {
        alert('수확할 작물이 없습니다!');
    }
}

// 물뿌리개 구매
function buyWateringCan() {
    if (gameState.money >= ITEMS.WATERING_CAN.PRICE) {
        gameState.money -= ITEMS.WATERING_CAN.PRICE;
        updateDisplay();
        
        // 랜덤 성장 속도 배수 결정 (2~5배)
        const multiplier = Math.floor(Math.random() * 
            (ITEMS.WATERING_CAN.MAX_MULTIPLIER - ITEMS.WATERING_CAN.MIN_MULTIPLIER + 1)) + 
            ITEMS.WATERING_CAN.MIN_MULTIPLIER;
        
        // 모든 밭에 성장 속도 배수 적용
        gameState.plots.forEach(plot => {
            // 이미 활성화된 효과가 있으면 제거
            if (plot.wateringCanTimer) {
                clearTimeout(plot.wateringCanTimer);
            }
            
            // 성장 배수 적용
            plot.activeGrowthMultiplier = multiplier;
            
            // 효과 종료 타이머 설정
            plot.wateringCanTimer = setTimeout(() => {
                plot.activeGrowthMultiplier = 1;
                // 효과 종료 알림
                showItemEffect('물뿌리개 효과 종료', '성장 속도가 원래대로 돌아왔습니다.');
            }, ITEMS.WATERING_CAN.EFFECT_DURATION);
        });
        
        // 구매 효과 표시
        showItemEffect('물뿌리개 사용!', `작물 성장 속도 ${multiplier}배 증가 (2분간)`);
        
        // 물 효과 표시
        showWateringEffect(`💧 성장 속도 ${multiplier}배 증가!`);
    } else {
        alert('돈이 부족합니다!');
    }
}

// 비료 구매
function buyFertilizer() {
    if (gameState.money >= ITEMS.FERTILIZER.PRICE) {
        gameState.money -= ITEMS.FERTILIZER.PRICE;
        updateDisplay();
        
        // 돈 나무 한 단계 성장
        const moneyTreePlot = gameState.plots.find(plot => plot.isMoneyTree);
        if (moneyTreePlot && moneyTreePlot.element.classList.contains('money-tree-growing')) {
            // 현재 타이머 정리
            if (moneyTreePlot.growthTimer) {
                clearTimeout(moneyTreePlot.growthTimer);
            }
            
            if (moneyTreePlot.timeUpdateTimer) {
                clearInterval(moneyTreePlot.timeUpdateTimer);
            }
            
            // 성장 단계 증가
            MONEY_TREE.CURRENT_STAGE += ITEMS.FERTILIZER.TREE_GROWTH_STAGES;
            
            // 최대 성장 단계 제한
            if (MONEY_TREE.CURRENT_STAGE >= MONEY_TREE.GROWTH_STAGES) {
                // 최종 성장 단계 도달
                moneyTreePlot.element.classList.remove('money-tree-growing');
                moneyTreePlot.element.classList.add('money-tree-ready');
                
                if (moneyTreePlot.growthStageElement) {
                    moneyTreePlot.growthStageElement.textContent = '수확 가능!';
                    moneyTreePlot.growthStageElement.classList.add('ready-text');
                }
                
                // 수확 가능 메시지 표시
                const harvestMessage = document.createElement('div');
                harvestMessage.className = 'harvest-message';
                harvestMessage.textContent = '수확 가능!';
                moneyTreePlot.element.appendChild(harvestMessage);
            } else {
                // 성장 단계 표시 업데이트
                if (moneyTreePlot.growthStageElement) {
                    moneyTreePlot.growthStageElement.textContent = `성장 중 (${MONEY_TREE.CURRENT_STAGE}/${MONEY_TREE.GROWTH_STAGES})`;
                }
                
                // 다음 단계 성장 시간 계산 (단계마다 1분씩 증가)
                const nextGrowthTime = MONEY_TREE.BASE_GROWTH_TIME * MONEY_TREE.CURRENT_STAGE;
                
                // 아이템 효과 적용 (물뿌리개 또는 스프링클러)
                let finalGrowthTime = nextGrowthTime;
                if (moneyTreePlot.activeGrowthMultiplier && moneyTreePlot.activeGrowthMultiplier > 1) {
                    finalGrowthTime = nextGrowthTime / moneyTreePlot.activeGrowthMultiplier;
                }
                
                // 다음 단계 성장 예약
                moneyTreePlot.growthTimer = setTimeout(() => {
                    // 성장 함수 호출
                    const growMoneyTree = function() {
                        // 성장 단계 업데이트
                        MONEY_TREE.CURRENT_STAGE++;
                        
                        // 성장 단계 표시 업데이트
                        if (moneyTreePlot.growthStageElement) {
                            if (MONEY_TREE.CURRENT_STAGE < MONEY_TREE.GROWTH_STAGES) {
                                // 다음 단계 성장 시간 계산 (단계마다 1분씩 증가)
                                const nextGrowthTime = MONEY_TREE.BASE_GROWTH_TIME * MONEY_TREE.CURRENT_STAGE;
                                
                                // 아이템 효과 적용 (물뿌리개 또는 스프링클러)
                                let finalGrowthTime = nextGrowthTime;
                                if (moneyTreePlot.activeGrowthMultiplier && moneyTreePlot.activeGrowthMultiplier > 1) {
                                    finalGrowthTime = nextGrowthTime / moneyTreePlot.activeGrowthMultiplier;
                                }
                                
                                // 다음 단계 성장 예약
                                moneyTreePlot.growthTimer = setTimeout(growMoneyTree, finalGrowthTime);
                                
                                // 남은 시간 표시 (분:초 형식)
                                const minutes = Math.floor(finalGrowthTime / 60000);
                                const seconds = Math.floor((finalGrowthTime % 60000) / 1000);
                                moneyTreePlot.growthStageElement.textContent = `성장 중 (${MONEY_TREE.CURRENT_STAGE}/${MONEY_TREE.GROWTH_STAGES}) - ${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
                                
                                // 남은 시간 업데이트 타이머
                                if (moneyTreePlot.timeUpdateTimer) {
                                    clearInterval(moneyTreePlot.timeUpdateTimer);
                                }
                                
                                const startTime = Date.now();
                                moneyTreePlot.timeUpdateTimer = setInterval(() => {
                                    const elapsedTime = Date.now() - startTime;
                                    const remainingTime = finalGrowthTime - elapsedTime;
                                    
                                    if (remainingTime <= 0) {
                                        clearInterval(moneyTreePlot.timeUpdateTimer);
                                        return;
                                    }
                                    
                                    const remainingMinutes = Math.floor(remainingTime / 60000);
                                    const remainingSeconds = Math.floor((remainingTime % 60000) / 1000);
                                    moneyTreePlot.growthStageElement.textContent = `성장 중 (${MONEY_TREE.CURRENT_STAGE}/${MONEY_TREE.GROWTH_STAGES}) - ${remainingMinutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
                                }, 1000);
                            } else {
                                // 최종 성장 단계 도달
                                moneyTreePlot.element.classList.remove('money-tree-growing');
                                moneyTreePlot.element.classList.add('money-tree-ready');
                                moneyTreePlot.growthStageElement.textContent = '수확 가능!';
                                moneyTreePlot.growthStageElement.classList.add('ready-text');
                                
                                // 타이머 정리
                                if (moneyTreePlot.timeUpdateTimer) {
                                    clearInterval(moneyTreePlot.timeUpdateTimer);
                                    moneyTreePlot.timeUpdateTimer = null;
                                }
                                
                                // 수확 가능 메시지 표시
                                const harvestMessage = document.createElement('div');
                                harvestMessage.className = 'harvest-message';
                                harvestMessage.textContent = '수확 가능!';
                                moneyTreePlot.element.appendChild(harvestMessage);
                            }
                        }
                    };
                    
                    growMoneyTree();
                }, finalGrowthTime);
                
                // 남은 시간 표시 (분:초 형식)
                const minutes = Math.floor(finalGrowthTime / 60000);
                const seconds = Math.floor((finalGrowthTime % 60000) / 1000);
                moneyTreePlot.growthStageElement.textContent = `성장 중 (${MONEY_TREE.CURRENT_STAGE}/${MONEY_TREE.GROWTH_STAGES}) - ${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
                
                // 남은 시간 업데이트 타이머
                if (moneyTreePlot.timeUpdateTimer) {
                    clearInterval(moneyTreePlot.timeUpdateTimer);
                }
                
                const startTime = Date.now();
                moneyTreePlot.timeUpdateTimer = setInterval(() => {
                    const elapsedTime = Date.now() - startTime;
                    const remainingTime = finalGrowthTime - elapsedTime;
                    
                    if (remainingTime <= 0) {
                        clearInterval(moneyTreePlot.timeUpdateTimer);
                        return;
                    }
                    
                    const remainingMinutes = Math.floor(remainingTime / 60000);
                    const remainingSeconds = Math.floor((remainingTime % 60000) / 1000);
                    moneyTreePlot.growthStageElement.textContent = `성장 중 (${MONEY_TREE.CURRENT_STAGE}/${MONEY_TREE.GROWTH_STAGES}) - ${remainingMinutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
                }, 1000);
            }
        }
        
        // 모든 옥수수 즉시 성장
        gameState.plots.forEach(plot => {
            if (!plot.isMoneyTree && (plot.state === GROWTH_STAGES.SEED || plot.state === GROWTH_STAGES.GROWING)) {
                // 타이머 정리
                if (plot.growthTimer) {
                    clearTimeout(plot.growthTimer);
                    plot.growthTimer = null;
                }
                
                // 즉시 수확 가능 상태로 변경
                plot.state = GROWTH_STAGES.READY;
                if (plot.cropElement) {
                    plot.cropElement.className = 'crop ready';
                }
                plot.element.classList.add('ready');
                
                // 수확 가능 메시지 표시
                if (plot.growthStageElement) {
                    plot.growthStageElement.textContent = '수확 가능!';
                    plot.growthStageElement.classList.add('ready-text');
                }
            }
        });
        
        // 구매 효과 표시
        showItemEffect('비료 사용!', '모든 작물 즉시 성장 & 돈 나무 한 단계 성장');
    } else {
        alert('돈이 부족합니다!');
    }
}

// 스프링클러 구매
function buySprinkler() {
    if (gameState.money >= ITEMS.SPRINKLER.PRICE) {
        gameState.money -= ITEMS.SPRINKLER.PRICE;
        updateDisplay();
        
        // 랜덤 성장 속도 배수 결정 (2~5배)
        const multiplier = Math.floor(Math.random() * 
            (ITEMS.SPRINKLER.MAX_MULTIPLIER - ITEMS.SPRINKLER.MIN_MULTIPLIER + 1)) + 
            ITEMS.SPRINKLER.MIN_MULTIPLIER;
        
        // 모든 밭에 성장 속도 배수 적용
        gameState.plots.forEach(plot => {
            // 이미 활성화된 효과가 있으면 제거
            if (plot.sprinklerTimer) {
                clearTimeout(plot.sprinklerTimer);
            }
            
            // 성장 배수 적용
            plot.activeGrowthMultiplier = multiplier;
            
            // 효과 종료 타이머 설정
            plot.sprinklerTimer = setTimeout(() => {
                plot.activeGrowthMultiplier = 1;
                // 효과 종료 알림
                showItemEffect('스프링클러 효과 종료', '성장 속도가 원래대로 돌아왔습니다.');
            }, ITEMS.SPRINKLER.EFFECT_DURATION);
        });
        
        // 구매 효과 표시
        showItemEffect('스프링클러 사용!', `작물 성장 속도 ${multiplier}배 증가 (15분간)`);
        
        // 물 효과 표시
        showWateringEffect(`💧 성장 속도 ${multiplier}배 증가!`);
        
        // 스프링클러 자동 물주기 시작
        startAutoWatering();
    } else {
        alert('돈이 부족합니다!');
    }
}

// 아이템 효과 표시
function showItemEffect(title, description) {
    const effectElement = document.createElement('div');
    effectElement.className = 'item-effect';
    effectElement.innerHTML = `<h3>${title}</h3><p>${description}</p>`;
    document.body.appendChild(effectElement);
    
    // 3초 후 효과 제거
    setTimeout(() => {
        effectElement.classList.add('fade-out');
        setTimeout(() => {
            effectElement.remove();
        }, 1000);
    }, 3000);
}

// 스프링클러 자동 물주기 시작
function startAutoWatering() {
    // 이미 실행 중인 타이머가 있으면 제거
    if (gameState.autoWateringTimer) {
        clearInterval(gameState.autoWateringTimer);
    }
    
    // 자동 물주기 타이머 설정
    gameState.autoWateringTimer = setInterval(() => {
        // 모든 빈 밭에 씨앗 심기 (씨앗이 있을 경우)
        if (gameState.seeds > 0) {
            let emptyCropCount = 0;
            
            gameState.plots.forEach(plot => {
                if (!plot.isMoneyTree && plot.state === GROWTH_STAGES.EMPTY) {
                    emptyCropCount++;
                }
            });
            
            // 씨앗이 충분하면 모든 빈 밭에 심기
            if (gameState.seeds >= emptyCropCount && emptyCropCount > 0) {
                gameState.plots.forEach(plot => {
                    if (!plot.isMoneyTree && plot.state === GROWTH_STAGES.EMPTY) {
                        plantSeed(plot);
                    }
                });
                
                // 자동 물주기 효과 표시
                showWateringEffect();
            }
        }
    }, ITEMS.SPRINKLER.AUTO_WATER_INTERVAL);
}

// 물주기 효과 표시
function showWateringEffect() {
    const waterEffect = document.createElement('div');
    waterEffect.className = 'water-effect';
    waterEffect.textContent = '💧 자동 물주기 작동!';
    document.body.appendChild(waterEffect);
    
    // 2초 후 효과 제거
    setTimeout(() => {
        waterEffect.remove();
    }, 2000);
}

// 애니메이션 스타일 추가
const style = document.createElement('style');
style.textContent = `
@keyframes float-up {
    0% { transform: translate(-50%, -50%); opacity: 1; }
    100% { transform: translate(-50%, -150%); opacity: 0; }
}
`;
document.head.appendChild(style);

// 옥수수 업그레이드
function upgradeCorn() {
    // 업그레이드 비용 확인
    const upgradeCost = CORN_UPGRADE.UPGRADE_COST + (gameState.cornLevel - 1) * CORN_UPGRADE.PRICE_INCREASE;
    
    if (gameState.money >= upgradeCost) {
        // 돈 차감
        gameState.money -= upgradeCost;
        
        // 옥수수 레벨 증가
        gameState.cornLevel++;
        
        // 업그레이드 버튼 텍스트 업데이트
        const nextUpgradeCost = CORN_UPGRADE.UPGRADE_COST + (gameState.cornLevel - 1) * CORN_UPGRADE.PRICE_INCREASE;
        upgradeCornButton.textContent = `옥수수 업그레이드 (${nextUpgradeCost}원)`;
        
        // 화면 업데이트
        updateDisplay();
        
        // 업그레이드 효과 표시
        showItemEffect('옥수수 업그레이드 완료!', `옥수수 판매 가격 ${Math.floor(CORN_UPGRADE.PRICE_MULTIPLIER * 100)}% 증가`);
    } else {
        alert('돈이 부족합니다!');
    }
}

// 유전자조작 옥수수 타이머 시작
function startGMOCornTimer() {
    // 이미 실행 중인 타이머가 있으면 제거
    if (gameState.gmoTimer) {
        clearInterval(gameState.gmoTimer);
    }
    
    // 유전자조작 옥수수 등장 타이머 설정
    gameState.gmoTimer = setInterval(() => {
        // 30% 확률로 유전자조작 옥수수 등장
        if (Math.random() < GMO_CORN.APPEARANCE_CHANCE) {
            createGMOCorn();
        }
    }, GMO_CORN.APPEARANCE_INTERVAL);
    
    // 유전자조작 옥수수 번식 타이머 설정
    if (gameState.gmoSpreadTimer) {
        clearInterval(gameState.gmoSpreadTimer);
    }
    
    gameState.gmoSpreadTimer = setInterval(() => {
        spreadGMOCorn();
    }, GMO_CORN.SPREAD_INTERVAL);
}

// 유전자조작 옥수수 생성
function createGMOCorn() {
    // 수확 가능한 일반 옥수수가 있는 밭 찾기
    const readyPlots = gameState.plots.filter(plot => 
        !plot.isMoneyTree && 
        plot.state === GROWTH_STAGES.READY);
    
    if (readyPlots.length === 0) return;
    
    // 랜덤하게 하나의 밭 선택
    const randomIndex = Math.floor(Math.random() * readyPlots.length);
    const selectedPlot = readyPlots[randomIndex];
    
    // 유전자조작 옥수수로 변경
    convertToGMOCorn(selectedPlot);
}

// 일반 옥수수를 유전자조작 옥수수로 변경
function convertToGMOCorn(plot) {
    // 타이머 정리
    if (plot.growthTimer) {
        clearTimeout(plot.growthTimer);
        plot.growthTimer = null;
    }
    
    // 상태 변경
    plot.state = GROWTH_STAGES.GMO;
    plot.gmoClicks = 0; // 클릭 횟수 초기화
    plot.gmoWitherTimer = null; // 시들게 하는 타이머
    
    // 시각적 변경
    if (plot.cropElement) {
        // 유전자조작 옥수수는 항상 ready 상태로 표시
        plot.cropElement.className = 'crop gmo ready';
    }
    
    // 성장 단계 표시 업데이트
    if (plot.growthStageElement) {
        plot.growthStageElement.textContent = '유전자조작 옥수수!';
        plot.growthStageElement.classList.add('gmo-text');
    }
    
    // 경고 메시지 표시
    const warningMessage = document.createElement('div');
    warningMessage.className = 'gmo-warning';
    warningMessage.textContent = '위험! 클릭하세요!';
    plot.element.appendChild(warningMessage);
    
    // 5초 후 주변 작물 시들게 하는 타이머 설정
    plot.gmoWitherTimer = setTimeout(() => {
        witherSurroundingCrops(plot);
    }, GMO_CORN.WITHER_TIME);
    
    // 클릭 이벤트 변경
    plot.element.onclick = (e) => {
        e.stopPropagation(); // 기본 클릭 이벤트 중지
        handleGMOCornClick(plot);
    };
}

// 유전자조작 옥수수 클릭 처리
function handleGMOCornClick(plot) {
    // 농부 이동
    moveFarmerToPlot(plot);
    
    // 클릭 횟수 증가
    plot.gmoClicks++;
    
    // 클릭 효과 표시
    const clickEffect = document.createElement('div');
    clickEffect.className = 'gmo-click-effect';
    clickEffect.textContent = `${plot.gmoClicks}/${GMO_CORN.CLICKS_TO_REMOVE}`;
    clickEffect.style.position = 'absolute';
    clickEffect.style.left = `${Math.random() * 80 + 10}%`;
    clickEffect.style.top = `${Math.random() * 80 + 10}%`;
    clickEffect.style.color = 'red';
    clickEffect.style.fontWeight = 'bold';
    clickEffect.style.fontSize = '16px';
    clickEffect.style.zIndex = '100';
    clickEffect.style.pointerEvents = 'none';
    clickEffect.style.animation = 'float-up 0.5s forwards';
    
    plot.element.appendChild(clickEffect);
    
    // 0.5초 후 효과 제거
    setTimeout(() => {
        clickEffect.remove();
    }, 500);
    
    // 필요한 클릭 횟수에 도달하면 제거
    if (plot.gmoClicks >= GMO_CORN.CLICKS_TO_REMOVE) {
        removeGMOCorn(plot);
    }
}

// 유전자조작 옥수수 제거
function removeGMOCorn(plot) {
    // 시들게 하는 타이머 취소
    if (plot.gmoWitherTimer) {
        clearTimeout(plot.gmoWitherTimer);
        plot.gmoWitherTimer = null;
    }
    
    // 경고 메시지 제거
    const warningMessage = plot.element.querySelector('.gmo-warning');
    if (warningMessage) {
        warningMessage.remove();
    }
    
    // 성공 메시지 표시
    const successMessage = document.createElement('div');
    successMessage.className = 'gmo-success';
    successMessage.textContent = '제거 성공!';
    successMessage.style.position = 'absolute';
    successMessage.style.left = '50%';
    successMessage.style.top = '50%';
    successMessage.style.transform = 'translate(-50%, -50%)';
    successMessage.style.color = 'green';
    successMessage.style.fontWeight = 'bold';
    successMessage.style.fontSize = '20px';
    successMessage.style.zIndex = '100';
    successMessage.style.pointerEvents = 'none';
    
    plot.element.appendChild(successMessage);
    
    // 1초 후 메시지 제거 및 밭 초기화
    setTimeout(() => {
        successMessage.remove();
        resetPlot(plot);
        
        // 클릭 이벤트 복원
        plot.element.onclick = () => handlePlotClick(plot);
    }, 1000);
}

// 주변 작물 시들게 하기
function witherSurroundingCrops(centerPlot) {
    // 주변 밭 찾기
    const surroundingPlots = findSurroundingPlots(centerPlot);
    
    // 주변 밭의 작물 시들게 하기
    surroundingPlots.forEach(plot => {
        if (!plot.isMoneyTree && 
            (plot.state === GROWTH_STAGES.SEED || 
             plot.state === GROWTH_STAGES.GROWING || 
             plot.state === GROWTH_STAGES.READY)) {
            
            // 시들게 하는 효과 표시
            const witherEffect = document.createElement('div');
            witherEffect.className = 'wither-effect';
            witherEffect.textContent = '시들었습니다!';
            witherEffect.style.position = 'absolute';
            witherEffect.style.left = '50%';
            witherEffect.style.top = '50%';
            witherEffect.style.transform = 'translate(-50%, -50%)';
            witherEffect.style.color = 'brown';
            witherEffect.style.fontWeight = 'bold';
            witherEffect.style.fontSize = '16px';
            witherEffect.style.zIndex = '100';
            witherEffect.style.pointerEvents = 'none';
            
            plot.element.appendChild(witherEffect);
            
            // 1초 후 효과 제거 및 밭 초기화
            setTimeout(() => {
                witherEffect.remove();
                resetPlot(plot);
            }, 1000);
        }
    });
    
    // 유전자조작 옥수수도 시들게 하기
    const witherEffect = document.createElement('div');
    witherEffect.className = 'wither-effect';
    witherEffect.textContent = '번식 중...';
    witherEffect.style.position = 'absolute';
    witherEffect.style.left = '50%';
    witherEffect.style.top = '50%';
    witherEffect.style.transform = 'translate(-50%, -50%)';
    witherEffect.style.color = 'red';
    witherEffect.style.fontWeight = 'bold';
    witherEffect.style.fontSize = '16px';
    witherEffect.style.zIndex = '100';
    witherEffect.style.pointerEvents = 'none';
    
    centerPlot.element.appendChild(witherEffect);
    
    // 1초 후 효과 제거
    setTimeout(() => {
        witherEffect.remove();
    }, 1000);
}

// 주변 밭 찾기
function findSurroundingPlots(centerPlot) {
    const surroundingPlots = [];
    const radius = GMO_CORN.SPREAD_RADIUS;
    
    gameState.plots.forEach(plot => {
        // 자기 자신은 제외
        if (plot.id === centerPlot.id) return;
        
        // 맨해튼 거리 계산 (가로 + 세로 거리)
        const rowDistance = Math.abs(plot.row - centerPlot.row);
        const colDistance = Math.abs(plot.col - centerPlot.col);
        
        // 지정된 반경 내에 있는 밭만 포함
        if (rowDistance <= radius && colDistance <= radius) {
            surroundingPlots.push(plot);
        }
    });
    
    return surroundingPlots;
}

// 유전자조작 옥수수 번식
function spreadGMOCorn() {
    // 현재 유전자조작 옥수수가 있는 밭 찾기
    const gmoPlots = gameState.plots.filter(plot => 
        plot.state === GROWTH_STAGES.GMO);
    
    if (gmoPlots.length === 0) return;
    
    // 각 유전자조작 옥수수에서 번식 시도
    gmoPlots.forEach(gmoPlot => {
        // 주변 밭 찾기
        const surroundingPlots = findSurroundingPlots(gmoPlot);
        
        // 번식 가능한 밭 찾기 (일반 작물이 있는 밭)
        const spreadablePlots = surroundingPlots.filter(plot => 
            !plot.isMoneyTree && 
            (plot.state === GROWTH_STAGES.SEED || 
             plot.state === GROWTH_STAGES.GROWING || 
             plot.state === GROWTH_STAGES.READY));
        
        if (spreadablePlots.length === 0) return;
        
        // 랜덤하게 하나의 밭 선택하여 번식
        const randomIndex = Math.floor(Math.random() * spreadablePlots.length);
        const targetPlot = spreadablePlots[randomIndex];
        
        // 유전자조작 옥수수로 변경
        convertToGMOCorn(targetPlot);
        
        // 번식 효과 표시
        const spreadEffect = document.createElement('div');
        spreadEffect.className = 'spread-effect';
        spreadEffect.textContent = '번식!';
        spreadEffect.style.position = 'absolute';
        spreadEffect.style.left = '50%';
        spreadEffect.style.top = '50%';
        spreadEffect.style.transform = 'translate(-50%, -50%)';
        spreadEffect.style.color = 'red';
        spreadEffect.style.fontWeight = 'bold';
        spreadEffect.style.fontSize = '20px';
        spreadEffect.style.zIndex = '100';
        spreadEffect.style.pointerEvents = 'none';
        spreadEffect.style.animation = 'pulse 0.5s infinite';
        
        targetPlot.element.appendChild(spreadEffect);
        
        // 1초 후 효과 제거
        setTimeout(() => {
            spreadEffect.remove();
        }, 1000);
    });
}

// 게임 시작
window.addEventListener('load', initGame);