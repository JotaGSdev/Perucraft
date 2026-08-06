import { FactionType } from '../factions/FactionData';

export interface GameSettings {
  humanFaction: FactionType;
  aiCount: number; // 1 to 7
}

export class MenuUI {
  private container: HTMLDivElement;
  public onStartGame?: (settings: GameSettings) => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'menu-container';
    this.setupStyles();
  }

  private setupStyles() {
    this.container.style.position = 'fixed';
    this.container.style.top = '0';
    this.container.style.left = '0';
    this.container.style.width = '100vw';
    this.container.style.height = '100vh';
    this.container.style.backgroundColor = 'rgba(10, 8, 12, 0.95)';
    this.container.style.display = 'flex';
    this.container.style.flexDirection = 'column';
    this.container.style.alignItems = 'center';
    this.container.style.justifyContent = 'center';
    this.container.style.zIndex = '9999';
    this.container.style.color = '#FFFFFF';
    this.container.style.fontFamily = "'Outfit', 'Cinzel', sans-serif";

    document.body.appendChild(this.container);
  }

  public showMenu() {
    this.container.style.display = 'flex';
    this.renderLobby();
  }

  public hideMenu() {
    this.container.style.display = 'none';
  }

  public showGameOver(victory: boolean, onRestart: () => void) {
    this.container.style.display = 'flex';
    this.container.innerHTML = `
      <div style="background: #1A181B; border: 3px solid ${victory ? '#FFD700' : '#E74C3C'}; padding: 40px; border-radius: 12px; text-align: center; max-width: 500px; box-shadow: 0 0 30px rgba(0,0,0,0.8);">
        <h1 style="color: ${victory ? '#FFD700' : '#E74C3C'}; font-size: 42px; margin-bottom: 10px;">
          ${victory ? '¡VICTORIA GLORIOSA!' : '¡DERROTA EN COMBATE!'}
        </h1>
        <p style="font-size: 18px; color: #CCCCCC; margin-bottom: 30px;">
          ${victory ? 'Has conquistado los territorios andinos e impuesto tu hegemonía.' : 'Tus fuerzas han sucumbido ante los invasores enemigos.'}
        </p>
        <button id="restart-btn" style="background: #D35400; color: white; border: none; padding: 14px 36px; font-size: 18px; font-weight: bold; border-radius: 6px; cursor: pointer;">
          JUGAR DE NUEVO
        </button>
      </div>
    `;

    document.getElementById('restart-btn')?.addEventListener('click', () => {
      this.hideMenu();
      onRestart();
    });
  }

  private renderLobby() {
    let selectedFaction: FactionType = FactionType.SOL;
    let aiCount: number = 1;

    this.container.innerHTML = `
      <div style="background: #161418; border: 2px solid #DAA520; padding: 30px; border-radius: 16px; max-width: 650px; width: 90%; box-shadow: 0 0 40px rgba(218,165,32,0.25);">
        <h1 style="color: #FFD700; font-size: 36px; text-align: center; margin-top: 0; text-transform: uppercase; letter-spacing: 2px;">
          PERUCRAFT
        </h1>
        <p style="text-align: center; color: #AAAAAA; margin-bottom: 25px;">
          Estrategia en Tiempo Real (RTS) inspirada en la historia peruana
        </p>

        <!-- Faction Selector -->
        <h3 style="color: #FFD700; margin-bottom: 10px;">1. Elige tu Facción Jugable:</h3>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 25px;">
          <div class="faction-card selected" data-faction="${FactionType.SOL}" style="background: #252129; border: 2px solid #FFD700; padding: 15px; border-radius: 8px; cursor: pointer; text-align: center;">
            <h4 style="color: #FFD700; margin: 0 0 5px 0;">☀️ Sol</h4>
            <p style="font-size: 11px; color: #BBB; margin: 0;">Imperio Inca. Mita, Hondas y Favor del Inti.</p>
          </div>
          <div class="faction-card" data-faction="${FactionType.NAZCA}" style="background: #252129; border: 2px solid #444; padding: 15px; border-radius: 8px; cursor: pointer; text-align: center;">
            <h4 style="color: #DEB887; margin: 0 0 5px 0;">🦅 Nazca</h4>
            <p style="font-size: 11px; color: #BBB; margin: 0;">Invocaciones aéreas y Energía Ancestral.</p>
          </div>
          <div class="faction-card" data-faction="${FactionType.IBERICA}" style="background: #252129; border: 2px solid #444; padding: 15px; border-radius: 8px; cursor: pointer; text-align: center;">
            <h4 style="color: #3498DB; margin: 0 0 5px 0;">⚔️ Ibérica</h4>
            <p style="font-size: 11px; color: #BBB; margin: 0;">Arcabuces, pólvora, cañones y caballos.</p>
          </div>
        </div>

        <!-- AI Opponents Selector -->
        <h3 style="color: #FFD700; margin-bottom: 10px;">2. Cantidad de Oponentes IA (1 a 7):</h3>
        <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 30px;">
          <input type="range" id="ai-slider" min="1" max="7" value="1" style="flex: 1; accent-color: #D35400; cursor: pointer;">
          <span id="ai-count-val" style="font-size: 22px; font-weight: bold; color: #FFD700; min-width: 80px;">1 IA</span>
        </div>

        <button id="start-btn" style="width: 100%; background: linear-gradient(135deg, #D35400, #C0392B); color: white; border: none; padding: 16px; font-size: 20px; font-weight: bold; border-radius: 8px; cursor: pointer; text-transform: uppercase; letter-spacing: 1px; box-shadow: 0 4px 15px rgba(211,84,0,0.4);">
          INICIAR BATALLA
        </button>
      </div>
    `;

    // Event listeners for cards
    const cards = this.container.querySelectorAll('.faction-card');
    cards.forEach((card) => {
      card.addEventListener('click', () => {
        cards.forEach((c) => ((c as HTMLElement).style.borderColor = '#444'));
        (card as HTMLElement).style.borderColor = '#FFD700';
        selectedFaction = (card as HTMLElement).dataset.faction as FactionType;
      });
    });

    // Slider listener
    const slider = this.container.querySelector('#ai-slider') as HTMLInputElement;
    const countVal = this.container.querySelector('#ai-count-val') as HTMLElement;
    slider.addEventListener('input', () => {
      aiCount = parseInt(slider.value, 10);
      countVal.innerText = `${aiCount} ${aiCount === 1 ? 'IA' : 'IAs'}`;
    });

    // Start button listener
    this.container.querySelector('#start-btn')?.addEventListener('click', () => {
      this.hideMenu();
      if (this.onStartGame) {
        this.onStartGame({
          humanFaction: selectedFaction,
          aiCount,
        });
      }
    });
  }
}
