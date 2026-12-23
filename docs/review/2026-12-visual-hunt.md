# Rodada de bugs visuais (05/12/2026)

**Origem:** 4 caçadores (modelo Fable), um por área: personagens, interiores, rua e interface. Cada um montou estados no jogo e fez capturas a 2× (Playwright, `deviceScaleFactor: 2`). Os achados citam a captura, os passos e a causa provável.
**Verificação:** abri as capturas dos achados de maior peso; todas mostram o problema descrito. A causa `arquivo:linha` é suspeita do caçador e não foi confirmada por teste. Cada correção começa por um teste que falha; se o teste não falhar, o achado cai.
**Dados brutos (locais, ignorados pelo git):** `reports/visual-hunt/findings-all.json` (55 achados) e as capturas em `reports/visual-hunt/shots/`. Specs reaproveitáveis ficam em `reports/visual-hunt/specs/`.

## Grupos por causa-raiz (ordem sugerida)

### V1. Sentar e deitar quebram a figura (alta)
Uma só causa provável: o recorte da frente do assento (`seatFront`, `piece-art.ts:82-87`) e a pose sentada (`art.ts:108-127`).
- **actors-1:** na cama, o rosto é cortado ao meio por uma linha reta e o cobertor vaza por baixo da cama. Afeta criança, adulto e gato.
- **actors-6, rooms-8, rooms-9:** as pernas do adulto sentado ficam desencaixadas. O sapato sai por baixo do sofá, a perna some dentro do vaso, e um toco da perna da mesa de piquenique fica por cima da perna.
- **actors-11, actors-14:** o vestido ou a saia de quem senta abre uma fenda em cunha que mostra a almofada. A capa do Super-Homem fica rígida e é cortada em linha reta.
- **actors-2:** o prato, o livro ou o ursinho na mão de quem está deitado fica em pé, girado 90° (`figure-frame.ts:50`).
- **actors-3, actors-15:** o zZ e a sombra do gato dormindo aparecem na parede ou flutuam sobre quem está ao lado (`art.ts:22-23,38`, `pose.ts:24`).
- **actors-7:** o anel de seleção de quem está sentado aparece cortado sob o sofá.
- **actors-9:** duas pessoas sentadas na mesa de piquenique ficam uma em cima da outra (os assentos estão a 56 de distância).
- **actors-8, rooms-7:** quem senta na escrivaninha ou na carteira fica sentado no ar, na frente do tampo. *Decidir:* pode ser o visual aceito na aula.

### V2. Personagem some ou aparece no lugar errado na primeira visita (alta)
- **outside-1:** na primeira visita da sessão a um lugar, quem passa pela porta some (escola, rua) ou surge longe da porta (em casa, perto do palco). O save fica certo. Causa provável: `scene.ts:112` sai cedo para carregar a arte, e `place-change.ts:34` já dispara o "emerge" com as figuras do lugar antigo.

### V3. Roupas com buracos (média)
- **actors-10:** nos looks "overalls" e "gardener", o peito é transparente e mostra o tapete ou o cabelo (paths de `body-overalls` em `human.svg`).
- **actors-13:** no look "nurse", o decote em V é transparente.

### V4. Camadas na ordem errada (média e baixa)
- **actors-4:** quem é arrastado passa por trás do sofá e dos outros personagens (`scene-figures.ts:33-37`).
- **actors-5:** o peixe na "mão" do gato cobre o rosto dele (`pose.ts:36`).
- **outside-5:** à noite, as estrelas aparecem por cima de telhados, paredes e placas.
- **outside-7:** à noite, dentro de casa, o vidro azul da janela cobre a cortina e as travessas.
- **outside-8:** o pássaro voa na frente dos prédios.
- **outside-10, outside-14:** o brilho da janela acesa e a faixa do telhado (no estádio e no clube) passam por cima da placa com o nome.
- **outside-11:** a luminária e a caixa de correio ficam sobre a janela (escritório) e sobre o portão (bombeiros).
- **outside-12:** na rua, a estrela da seleção invade a etiqueta do nome.
- **outside-13, rooms-11:** uma figura solta atrás do banco, do poste do balanço ou colada no guarda-roupa é desenhada na frente deles.

### V5. Rua: coisas que não aparecem (média)
- **outside-2:** escolher a cor da fachada não muda nada. Causa provável: `setTint` não funciona com `Phaser.CANVAS` (`main.ts:257`, `street.ts:53`, `door-effect.ts:40`).
- **outside-3:** o topo dos prédios fica cortado. A 1024 x 768 isso acontece na casa de 3 andares; a 844 x 390, já nos prédios de 2 andares (`viewport.ts:7`).
- **outside-4:** a placa "Pracinha do encontro" nunca aparece, porque fica em y=85, acima da área visível.
- **outside-6, outside-9:** à noite, os canteiros, o regador e a cesta continuam com cor de dia. O "mordido" da lua aparece como um disco de outra cor.

### V6. Peças e catálogo (média e baixa)
- **rooms-1:** o letreiro neon espelhado fica com o texto ao contrário (`piece-art.ts:44`).
- **rooms-2:** o Ateliê novo já vem com o neon de parede apoiado no chão (`rooms.ts:59`).
- **rooms-3, rooms-4:** na geladeira aberta da casa inicial, o lanche e o peixe aparecem soltos e grandes, por cima dos ícones da despensa, e os peixes invadem a porta (`fridge-stock.ts:19-30`).
- **rooms-5:** o Jardim e o Parquinho novos vêm com uma peça tapando a outra (`rooms.ts:30`).
- **rooms-6:** o puxador do abajur flutua sem a cordinha.
- **rooms-10:** no Criar, a moldura de seleção é bem maior que o guarda-roupa (`furniture-scale.ts:9`).
- **ui-4:** no catálogo, a miniatura da "Prateleira de mercado" e da "Caixa do mercado" mostra uma fileira minúscula de desenhos em vez da peça.

### V7. Interface (alta a baixa)
- **ui-1 (alta):** na corda, a Bia, que é quem pula, e a própria corda ficam escondidas atrás do painel do jogo (`game-space.ts:44-56`).
- **ui-2:** em Ampliar, a cena sobe para baixo do cabeçalho. A 844, o inspetor cobre os botões do Construir (`immersive.css:2`).
- **ui-3:** a 844, com uma peça selecionada, o catálogo vira uma tira de 68 px com os cartões cortados.
- **ui-5:** a 844, o anel de ações vai para o canto e cobre a cabeça e o balão de quem está ali (`controls.ts:114-124`).
- **ui-6, ui-7:** no Mapa, o texto rolado vaza na fresta entre o título e as abas. A 844, o cabeçalho fixo ocupa quase metade do diálogo (`home-menu.css:2-4`).
- **ui-8:** a aba tocada perde o verde de selecionada, porque o hover vence o `aria-pressed` (`immersive.css:7`).
- **ui-9:** na Turma, o lápis de renomear cobre a cabeça da Bia.
- **ui-10, ui-11:** o botão Turma é mais alto que os vizinhos. Brincar e Criar deslizam uns 37 px ao entrar em Criar, porque Receitas some do cabeçalho.
- **ui-12 a ui-15:** cartões de Objetos com alturas diferentes; painéis cortados a 844 sem indicação de rolagem; o ícone do Som desligado continua com as ondas; os retratos dos adultos alternam entre busto e corpo inteiro.

## Para decidir
- **actors-8 / rooms-7:** sentado na carteira, na frente do tampo: é o visual aceito?
- **actors-12:** no abraço num gato, o braço estica quase até o chão. Segue `hug-embrace.ts:20-24`; pode ser intencional.

## Não coberto
Quadros intermediários da animação de porta, amanhecer em detalhe, interiores de instituições à noite, balões de necessidade na cena (não apareceram em 35 min de relógio falso), virar de lado, prévia de novo cômodo ou andar, espelho e biblioteca.

## Plano de correção (dezembro/2026)

Os 55 achados não viram uma lista de 55 consertos: entram nos pacotes de refino visual pela causa que compartilham.

| Pacote | O que entrega | Achados |
| --- | --- | --- |
| A. Primeiros minutos | Quem chega aparece, corda visível, geladeira legível, vestido inteiro, fogão em casa, escola e mercado na rua, receita que leva ao fogão | outside-1, ui-1, rooms-3, rooms-4, actors-11 |
| B. Rua bonita | Céu, árvores, calçada, fachadas próprias e noite | outside-2 a outside-14 |
| C. Personagens vivos | Perfil ao andar, braços e poses, sentar e deitar corretos | actors-1 a actors-10, actors-12 a actors-15, rooms-7, rooms-8, rooms-9, rooms-11 |
| D. Sobras | Interface e catálogo | rooms-1, rooms-2, rooms-5, rooms-6, rooms-10, ui-2 a ui-15 |

### Pacote A: decisões

- **Jogo novo** é o que não tem nenhuma das cinco chaves de save. Um save ilegível ou o armazenamento bloqueado abrem a casa de sempre, sem escola nem mercado: não dá para afirmar que ali nunca houve um jogo. `src/persistence/new-game.test.ts` guarda a impressão digital de cada tipo de save antigo, gravada antes da mudança.
- **Rua do jogo novo:** casa, terreno livre, escola e mercado. O terreno livre fica ao lado da casa porque quem sai precisa ver a placa que convida a construir. A câmera da saída também foi corrigida: se a placa mais próxima está longe demais, ela mostra quem saiu (antes parava no meio do caminho, sem ninguém).
- **Sala do jogo novo:** o fogão fica ao lado da geladeira, e o palco e Rui vão um pouco para a direita. A sala dos saves não muda.
- **Geladeira aberta no início:** continua aberta, porque fechada esconderia a única comida pronta da casa. O que mudou foi a arrumação: três prateleiras, com lanche e peixe fora da despensa.
- **Receita do livro:** com fogão no cômodo, quem está escolhido anda até ele e a bancada abre. Em outro cômodo da casa, o balão leva pela porta. Fora de casa, o Mapa marca a casa. Sem fogão, o cartão dele brilha em Criar.
- **Vestido de quem senta:** a barra dobra sem girar. A pose sentada completa fica no pacote C.

### Pacote B: decisões

- **Altura dos prédios:** o andar extra mede 62 unidades (eram 112). A rua do tablet mostra a partir de y 110, e o telhado de três andares passava disso. No celular, o de dois andares cabe inteiro.
- **Fachadas próprias:** cada um dos dez modelos tem telhado, vidros e entrada seus, em `panoramic-facade.ts`. As fachadas antigas de instituição e de esporte já não eram usadas em nenhuma tela e saíram do código.
- **Cor da casa:** faz parte da arte da fachada e da chave da textura. O jogo desenha em canvas, onde `setTint` não tem efeito, e por isso a cor escolhida nunca aparecia na rua.
- **Janelas à noite:** a sala usa a mesma arte da parede com outro céu atrás do vidro. Cortina, travessas e prateleiras ficam na frente do céu. A textura é desenhada só quando escurece, fora do carregador da cena, para não atrasar a troca de cômodo.
- **Céu da rua:** as estrelas desviam dos prédios e da copa, a lua é recortada e o pássaro passa atrás das casas.
- **Pracinha:** banco, balanço e placa têm profundidade fixa. Quem é solto atrás deles fica atrás.
- **Câmera ao reabrir:** recarregar o jogo na rua abre em quem está escolhido. Antes abria sempre na praça, e quem estava longe não aparecia. Este defeito não estava entre os 55.
- **Saves:** nada muda em `src/domain` nem em `src/persistence`.

### Pacote C: decisões

- **Faixa da frente do móvel:** só a caminha do gato redesenha a borda por cima de quem está nela. Nos outros assentos a faixa cortava pernas, rosto ou o anel de seleção.
- **Escrivaninha e carteira:** quem senta fica atrás do tampo, de frente para nós, e o que segura fica em cima dele. Na escrivaninha o corpo vai um pouco para o lado, para não ficar atrás da tela.
- **Cama:** a cabeça sobe até o travesseiro, só no desenho. O retângulo escuro listrado saiu da arte da cama, porque aparecia atrás de quem dorme. O cobertor do gato começa abaixo do queixo.
- **Objeto na mão:** deitado, fica sobre o peito e não gira com o corpo. O gato segura junto das patas, sem tapar o rosto.
- **Quem está na mão da criança** passa na frente de todos os móveis e pessoas, com o que segura.
- **Abraço no gato:** o gato é levantado até o peito, e o braço cruza abaixo do queixo dele.
- **Piquenique (actors-9):** os quatro lugares se afastam no desenho até um rosto não cobrir o outro. Os braços de vizinhos ainda se tocam: o banco não tem largura para quatro corpos inteiros.
- **Pés sobre o móvel (rooms-11):** não corrigido. Quem para nos últimos 20 px antes da base de um móvel é desenhado na frente dele. Mudar essa regra põe pernas atrás de móveis baixos, e mudar a posição desenhada separa a figura do lugar salvo.
- **Perfil ao andar:** olhos, sobrancelhas e boca viram juntos para o lado do passo. Um perfil inteiro não sai das camadas atuais: nariz e bochechas fazem parte do desenho da cabeça, e cada roupa é um desenho de frente. Pede arte nova por personagem e por roupa.
- **Saves:** os lugares dos assentos não mudam em `src/domain`, porque o save só é aceito com a pessoa exatamente no ponto do assento. O único toque ali foi exportar `deskKinds`.

### Pacote D: decisões

- **Ampliar (ui-2):** a cena fica no mesmo lugar, abaixo do cabeçalho. O painel da peça escolhida sai e volta em Decorar.
- **Cabeçalho (ui-10, ui-11):** Brincar e Criar ficam no meio da tela nos dois modos. Os rostos do botão Turma diminuem para ele caber na linha.
- **Aba tocada (ui-8):** o realce de quem passa o dedo ou o mouse não pinta mais por cima do botão escolhido.
- **Celular deitado (ui-3, ui-7, ui-13):** com uma peça escolhida, o painel dela vira uma faixa com cores e botões, sob o catálogo. No Mapa, título e abas dividem a mesma linha. O livro de receitas ocupa a altura da tela e passa por cima do cabeçalho enquanto está aberto. A bancada e o mercado ganham altura, mas ainda rolam.
- **Anel de ações (ui-5):** sem lugar inteiro de nenhum lado, vai para o lado em que cobre menos a fala.
- **Turma (ui-9, ui-15):** o lápis fica na altura das pernas do retrato. Os adultos aparecem de corpo inteiro desde a primeira abertura, assim que a folha deles é lida.
- **Neon (rooms-1):** nunca é desenhado espelhado, nem em saves antigos, e o botão Espelhar fica desligado para ele.
- **Cômodos novos (rooms-2, rooms-5):** neon e quadro nascem na parede. No jardim e no parquinho a terceira peça continua mais ao fundo, agora entre as outras duas, e o lado direito fica livre para a amarelinha. Cômodos que já existem não mudam.
- **Moldura da peça (rooms-10):** segue o tamanho desenhado. No guarda-roupa ainda sobra um pouco em cima, que é a margem da própria arte.
