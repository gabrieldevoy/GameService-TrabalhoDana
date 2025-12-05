# 🎮 GameService  
### Aplicação educacional para comparação de algoritmos de busca sobre um dataset de jogos

O **GameService** é um projeto desenvolvido para demonstrar e comparar três métodos de busca aplicados a um dataset local contendo **5.000 jogos**.  
Cada método possui sua própria seção, seu painel independente e seu relatório automático de desempenho (Timing), facilitando a visualização prática da eficiência de cada algoritmo.

Este projeto foi criado para atender aos requisitos da **Atividade N2 — Tabelas Hash**, da disciplina **Algoritmos e Estrutura de Dados 2**, ministrada pela professora **Dana Tomazett**.

---

# 👤 Informações do Aluno

- **Nome:** Gabriel de Godoy Santos  
- **Matrícula:** 20241243116  
- **Matéria:** Algoritmos e Estrutura de Dados 2  
- **Professora:** Dana Tomazett  

---

# 🚀 Como executar

### ✔ Pré-requisitos
- Visual Studio Code  
- Extensão **Live Server**

### ✔ Passo a passo
1. Extraia a pasta do projeto `.zip`
2. Abra a pasta **GameService** no VSCode  
3. Abra:
   ```
   src/index.html
   ```
4. Clique com o botão direito → **Open with Live Server**
5. O sistema abrirá no navegador.

---

# 📂 Estrutura do Projeto

```
GameService/
 ├── src/
 │    ├── index.html
 │    ├── styles.css
 │    ├── main.js
 │    ├── data/games.csv
 │    └── assets/
 ├── README.md
```

---

# 🧠 Algoritmos de Busca Implementados

## 🔵 Busca Sequencial
Percorre a lista inteira, registro por registro.  
Complexidade: **O(n)**

## 🟢 Busca Indexada
Utiliza índice ordenado e busca binária.  
Complexidade: **O(log n)**

## 🔴 Busca HashMap
Usa conversão hash para acesso direto.  
Complexidade: **O(1)**

---

# ⏱ Benchmark Automático
Cada busca executa automaticamente 30 repetições, exibindo:
- Média  
- Desvio padrão  
- Mínimo  
- Máximo  

---

# 🗃 Catálogo
Lista os **5.000 jogos** do dataset, permitindo navegação e exploração completa.

---

# 🖼 Nota sobre Imagens nos Cards
Os cards ainda **não possuem imagens** para manter o projeto leve.  
O sistema já está preparado para receber imagens futuramente.

---

# 📌 Tecnologias Utilizadas
- HTML5  
- CSS3  
- JavaScript  
- VSCode + Live Server  
- CSV Dataset  

---

# 📄 Requisitos da Atividade — ATENDIDOS
| Requisito | OK |
|-----------|----|
| Dataset ≥ 5.000 registros | ✔ |
| Busca Sequencial | ✔ |
| Busca Indexada | ✔ |
| Busca HashMap | ✔ |
| Demostrar tempo das buscas | ✔ |
| README explicativo | ✔ |
| Código organizado | ✔ |

---

# 👤 Autor
**Gabriel de Godoy Santos**  
Matrícula: **20241243116**  
Disciplina: *Algoritmos e Estrutura de Dados 2*  
Professora: **Dana Tomazett**

---

# 🔒 Licença
Uso exclusivamente acadêmico.
