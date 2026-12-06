/** Original sample lessons written for Studyhall, so visitors can try it without their own files. */
export interface SampleLesson { id: string; title: string; subject: string; pages: string[] }

export const SAMPLE_LESSONS: SampleLesson[] = [
  {
    id: "cell-biology",
    title: "The Cell and Its Organelles",
    subject: "Biology",
    pages: [
      `The cell is the basic unit of life. Every living thing, from a single bacterium to an elephant, is made of one or more cells. The cell theory states three ideas: all living things are made of cells, the cell is the smallest unit that can carry out the processes of life, and all cells come from existing cells by division.

Cells come in two main types. Prokaryotic cells, such as bacteria, are small and simple. They have no nucleus; their genetic material floats in a region called the nucleoid. Eukaryotic cells, found in plants, animals and fungi, are larger and contain a true nucleus surrounded by a membrane, as well as other membrane-bound structures called organelles.

Every cell is surrounded by a cell membrane. The membrane is made of a double layer of phospholipids with proteins scattered through it. It is described as selectively permeable, because it controls which substances can enter or leave the cell. Small molecules such as oxygen and carbon dioxide pass through easily, while larger or charged molecules need help from carrier and channel proteins.`,
      `The nucleus is the control centre of a eukaryotic cell. It contains DNA, the genetic instructions for making proteins and for passing traits to new cells. The nucleus is surrounded by a nuclear envelope with small pores that let messenger molecules move in and out. Inside the nucleus is the nucleolus, where ribosomes are assembled.

Mitochondria are often called the powerhouse of the cell. They carry out aerobic respiration, a process that releases energy from glucose using oxygen and stores it in a molecule called ATP. Cells that need a lot of energy, such as muscle cells, contain many mitochondria. Mitochondria have their own small loop of DNA, which supports the idea that they were once free-living bacteria.

Ribosomes are tiny structures that build proteins by joining amino acids together in the order set by the cell's genetic code. Some ribosomes float freely in the cytoplasm, while others are attached to the rough endoplasmic reticulum, a network of folded membranes that helps fold and transport proteins. The smooth endoplasmic reticulum has no ribosomes and makes lipids. The Golgi apparatus then packages and labels proteins so they reach the right place.`,
      `Plant cells have three structures that animal cells do not. The cell wall, made mainly of cellulose, sits outside the membrane and gives the cell a fixed shape and support. Chloroplasts contain the green pigment chlorophyll and carry out photosynthesis, using light energy to turn carbon dioxide and water into glucose and oxygen. A large central vacuole stores water and keeps the cell firm, which is why a plant wilts when it lacks water.

Substances move in and out of cells in several ways. Diffusion is the movement of particles from an area of high concentration to an area of low concentration; it needs no energy. Osmosis is a special case of diffusion: the movement of water molecules across a selectively permeable membrane from a dilute solution to a more concentrated one. Active transport moves substances against their concentration gradient and therefore needs energy from ATP, which is supplied by respiration in the mitochondria.

To summarise: the membrane controls entry and exit, the nucleus stores genetic information, mitochondria release energy, ribosomes make proteins, and in plants the cell wall, chloroplasts and vacuole add support, food production and storage.`,
    ],
  },
  {
    id: "intro-html",
    title: "Introduction to HTML",
    subject: "Computer Science",
    pages: [
      `HTML stands for HyperText Markup Language. It is the language used to describe the structure of a web page. A browser such as Chrome reads an HTML file and displays the headings, paragraphs, images and links it describes. HTML is not a programming language: it does not make decisions or repeat actions. It is a markup language, which means it labels pieces of content so the browser knows what they are.

HTML uses elements, which are usually written as an opening tag, some content and a closing tag. For example, <p>Hello</p> is a paragraph element. The opening tag is <p>, the closing tag is </p>, and the closing tag always includes a forward slash. Some elements, such as <img> for images and <br> for a line break, are empty elements and have no closing tag.

Tags can carry attributes, which give extra information about an element. Attributes are written inside the opening tag as a name and a value, for example <a href="https://example.com">Visit</a>. Here href is the attribute that tells the link where to go. The <img> element uses the src attribute for the image file and the alt attribute for a text description, which screen readers read aloud to blind users.`,
      `Every HTML page follows the same basic structure. It starts with <!DOCTYPE html>, which tells the browser to use modern HTML. Everything else sits inside the <html> element. The <head> section holds information about the page that is not shown directly, such as the <title> that appears in the browser tab and links to style sheets. The <body> section holds everything the visitor actually sees.

Headings run from <h1> to <h6>. A page should have one <h1> for its main title, with <h2> and <h3> for sections and sub-sections, much like the chapters and sub-headings of a book. Using headings in the right order helps search engines and screen readers understand the page.

Lists come in two kinds. An unordered list, <ul>, shows bullet points, while an ordered list, <ol>, shows numbers. Each item in either list goes inside an <li> element. Links are created with the anchor element, <a>, and images with <img>. Tables use <table>, with <tr> for each row and <td> for each cell.`,
      `Modern HTML includes semantic elements, which describe the meaning of a section rather than just its appearance. Examples are <header> for the top of a page, <nav> for navigation links, <main> for the main content, <article> for a self-contained piece such as a blog post, and <footer> for the bottom of the page. Semantic HTML makes a page easier to maintain and more accessible.

Forms let users send information. The <form> element contains inputs such as <input type="text"> for a name, <input type="email"> for an email address and <button> to submit. Each input should have a <label> so users know what to type; labels are also essential for accessibility.

HTML works together with two other languages. CSS, or Cascading Style Sheets, controls colours, fonts and layout. JavaScript adds behaviour, such as responding to clicks. A simple way to remember the difference: HTML is the skeleton of the page, CSS is its clothing, and JavaScript is its muscles.`,
    ],
  },
  {
    id: "water-cycle",
    title: "The Water Cycle",
    subject: "Geography",
    pages: [
      `The water cycle, also called the hydrological cycle, is the continuous movement of water between the Earth's surface and the atmosphere. The total amount of water on Earth stays almost the same; it simply changes state and location. The cycle is driven by energy from the sun and by gravity.

Evaporation is the process in which liquid water from oceans, rivers and lakes turns into water vapour when it is heated by the sun. Oceans provide most of the water that evaporates. Plants also release water vapour through tiny pores in their leaves called stomata, a process known as transpiration. Together, evaporation and transpiration are called evapotranspiration.

As warm, moist air rises it cools. Cooler air cannot hold as much water vapour, so the vapour turns back into tiny liquid droplets around specks of dust. This change from gas to liquid is called condensation, and it is how clouds and fog form. Condensation is the opposite of evaporation.`,
      `When the droplets in a cloud join together and become too heavy to stay in the air, they fall to the ground as precipitation. Precipitation can be rain, snow, sleet or hail, depending on the temperature of the air. In tropical countries such as Nigeria, most precipitation falls as rain, with heavy rains during the wet season and much less during the dry season, when the harmattan wind blows dry, dusty air from the Sahara.

Once water reaches the ground, several things can happen. Some flows over the surface into streams and rivers; this is called surface runoff. Some soaks into the soil in a process called infiltration, and may continue down to become groundwater, stored in rocks called aquifers. Groundwater can feed wells and springs and slowly returns to rivers and the sea. Water can also be stored as ice in glaciers for thousands of years.

Collection is the stage where water gathers in oceans, lakes and rivers, ready to evaporate again and continue the cycle.`,
      `The water cycle matters for people and the environment. It supplies the fresh water used for drinking, farming and industry, moves heat around the planet, and shapes landscapes through erosion by rivers.

Human activity can change the cycle. Cutting down forests reduces transpiration and can lead to less local rainfall and more soil erosion. Paving land with concrete reduces infiltration, so more water runs off quickly, which increases the risk of flooding in cities. Climate change is warming the atmosphere; warmer air holds more water vapour, which can lead to heavier rainfall in some places and longer droughts in others.

Key words to remember: evaporation (liquid to gas), transpiration (water vapour from plants), condensation (gas to liquid), precipitation (water falling from clouds), infiltration (water soaking into the ground), runoff (water flowing over the surface) and groundwater (water stored underground in aquifers).`,
    ],
  },
];

export const sampleById = (id: string) => SAMPLE_LESSONS.find((s) => s.id === id);
