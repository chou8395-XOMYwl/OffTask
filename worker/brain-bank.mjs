// Reviewed, stable facts and clue entries. Kept server-side.
export const extraWords=`
ACORN|The nut of an oak tree
APRON|A garment that protects clothing while cooking
ARROW|A pointed projectile shot from a bow
ATTIC|The room directly under a roof
BADGER|A burrowing mammal with a striped face
BAKERY|A shop that makes bread and pastries
BEACON|A light used to guide ships or aircraft
BEAVER|A rodent known for building dams
BOTTLE|A narrow-necked container for liquid
BREEZE|A gentle wind
BUCKET|An open container with a handle
BUTTER|A dairy spread made by churning cream
CABIN|A small wooden house
CACTUS|A desert plant often covered in spines
CARPET|A soft floor covering
CARROT|An orange root vegetable
CHERRY|A small red fruit with a stone
CHISEL|A sharp-edged tool for carving wood or stone
CIRCLE|A round shape with no corners
CLOSET|A small storage space for clothing
CLOUD|A visible mass of water droplets in the sky
COBWEB|A spider’s old web
COFFEE|A drink brewed from roasted beans
CORAL|A marine animal that can form reefs
CROWN|A ceremonial headpiece worn by a monarch
CRYSTAL|A solid with an orderly repeating atomic structure
DAISY|A flower with white petals and a yellow center
DOLPHIN|A marine mammal known for its curved dorsal fin
DRAWER|A sliding storage compartment in furniture
DRAGON|A mythical fire-breathing creature
EAGLE|A large bird of prey often used as a national emblem
ELBOW|The joint between upper arm and forearm
FALCON|A bird of prey famous for fast dives
FERRY|A boat that carries people across a waterway
FINGER|One of the digits on your hand
FLANNEL|A soft woven fabric often used for plaid shirts
FLUTE|A woodwind instrument played by blowing across an opening
FOSSIL|Preserved remains or traces of ancient life
FUNNEL|A cone-shaped tool used to pour liquid into a narrow opening
GARLIC|A pungent cooking bulb divided into cloves
GLOBE|A spherical model of Earth
GRAVEL|Small loose stones used on paths
HELMET|Protective headgear
HONEY|A sweet food made by bees
ICICLE|A hanging spike of ice
IGLOO|A dome-shaped shelter made from snow blocks
JASMINE|A fragrant flowering plant often used in tea
JIGSAW|A puzzle made of interlocking pieces
KETTLE|A vessel used to boil water
KEYBOARD|A set of keys used to type on a computer
KOALA|An Australian marsupial that eats eucalyptus
LEMON|A sour yellow citrus fruit
LEOPARD|A big cat with rosette-shaped spots
LIZARD|A scaly reptile that typically has four legs and a long tail
LOBSTER|A large clawed marine crustacean
MARBLE|A small glass ball used in children’s games
MITTEN|A glove with one space for all four fingers
MUSHROOM|A fungus with a stalk and cap
NECKLACE|Jewelry worn around the neck
NEST|A structure a bird builds to lay eggs
NOODLE|A long thin strip of pasta
ORCHID|A flower family known for elaborate, often symmetrical blooms
OTTER|A playful aquatic mammal with dense fur
PALETTE|A board on which an artist mixes paints
PANCAKE|A flat breakfast cake cooked in a skillet
PEBBLE|A small smooth stone
PELICAN|A waterbird with a large throat pouch
PEPPER|A seasoning made from dried peppercorns
PILLOW|A soft cushion for your head in bed
PINEAPPLE|A tropical fruit with a spiky crown
POCKET|A small fabric pouch sewn into clothing
POTATO|A starchy tuber often mashed or fried
PRISM|A transparent solid that can split white light into colors
PUMPKIN|An orange squash often carved in autumn
RACKET|A strung frame used to hit a tennis ball
RADISH|A crisp peppery root vegetable
RAVEN|A large black bird related to the crow
RIBBON|A narrow strip of fabric used for decoration
ROBIN|A bird associated with a red or orange breast
SALMON|A fish famous for swimming upstream to spawn
SCISSORS|A cutting tool with two pivoting blades
SEASHELL|The hard outer covering left by a marine mollusk
SHADOW|A dark area formed when light is blocked
SHOVEL|A tool used for digging and moving soil
SKATE|A boot with a blade for gliding on ice
SPONGE|An absorbent material used for washing
SPOON|A utensil with a shallow bowl for eating soup
SQUIRREL|A bushy-tailed rodent that stores nuts
STAIR|A single step in a staircase
STAPLER|A device that fastens paper with metal staples
STATUE|A three-dimensional sculpture of a figure
STRAWBERRY|A red fruit with seeds on its surface
SUITCASE|A rectangular case for carrying travel clothes
TEAPOT|A vessel used for steeping and serving tea
TELESCOPE|An instrument for viewing distant objects in space
THIMBLE|A small protective cap worn on a finger while sewing
TOMATO|A red fruit commonly used in salads and sauces
TORCH|A portable burning light on a stick
TRACTOR|A powerful farm vehicle
TRUMPET|A brass instrument with three valves and a flared bell
TULIP|A spring flower with a cup-shaped bloom
VASE|A container used to display flowers
WAFFLE|A breakfast cake with a grid of square pockets
WALRUS|A marine mammal with long tusks
WATERFALL|Water flowing over a steep drop
WHEEL|A circular part that rotates on an axle
WILLOW|A tree often known for drooping branches
WOODPECKER|A bird that drills into tree trunks with its beak
YACHT|A boat used for pleasure or racing
ZEBRA|An African equine with black-and-white stripes
`.trim().split('\n').map(s=>s.split('|'));
const capitals=`Argentina|Buenos Aires;Austria|Vienna;Belgium|Brussels;Chile|Santiago;Colombia|Bogotá;Costa Rica|San José;Cuba|Havana;Czechia|Prague;Denmark|Copenhagen;Ecuador|Quito;Finland|Helsinki;Hungary|Budapest;Iceland|Reykjavík;India|New Delhi;Ireland|Dublin;Jamaica|Kingston;Kenya|Nairobi;Morocco|Rabat;Nepal|Kathmandu;New Zealand|Wellington;Norway|Oslo;Pakistan|Islamabad;Peru|Lima;Poland|Warsaw;Portugal|Lisbon;Romania|Bucharest;Senegal|Dakar;South Korea|Seoul;Sweden|Stockholm;Switzerland|Bern;Thailand|Bangkok;Turkey|Ankara;Uruguay|Montevideo;Vietnam|Hanoi;Zambia|Lusaka;Egypt|Cairo;Algeria|Algiers;Croatia|Zagreb;Estonia|Tallinn;Latvia|Riga;Lithuania|Vilnius;Slovakia|Bratislava;Slovenia|Ljubljana;Bulgaria|Sofia;Luxembourg|Luxembourg City;Malta|Valletta;Mongolia|Ulaanbaatar;Philippines|Manila;Tunisia|Tunis;Ghana|Accra`.split(';').map(s=>s.split('|'));
const elements=`Hydrogen|H;Helium|He;Lithium|Li;Beryllium|Be;Boron|B;Carbon|C;Nitrogen|N;Fluorine|F;Neon|Ne;Sodium|Na;Magnesium|Mg;Aluminum|Al;Silicon|Si;Phosphorus|P;Sulfur|S;Chlorine|Cl;Argon|Ar;Potassium|K;Calcium|Ca;Titanium|Ti;Chromium|Cr;Manganese|Mn;Cobalt|Co;Nickel|Ni;Copper|Cu;Zinc|Zn;Bromine|Br;Krypton|Kr;Tin|Sn;Iodine|I;Xenon|Xe;Barium|Ba;Tungsten|W;Platinum|Pt;Mercury|Hg;Lead|Pb;Uranium|U`.split(';').map(s=>s.split('|'));
const books=`Frankenstein|Mary Shelley;Dracula|Bram Stoker;The Great Gatsby|F. Scott Fitzgerald;Moby-Dick|Herman Melville;The Adventures of Tom Sawyer|Mark Twain;A Christmas Carol|Charles Dickens;Jane Eyre|Charlotte Brontë;Wuthering Heights|Emily Brontë;Little Women|Louisa May Alcott;The Secret Garden|Frances Hodgson Burnett;Treasure Island|Robert Louis Stevenson;The Wonderful Wizard of Oz|L. Frank Baum;Alice’s Adventures in Wonderland|Lewis Carroll;The Lion, the Witch and the Wardrobe|C. S. Lewis;The Time Machine|H. G. Wells;The Call of the Wild|Jack London;The Old Man and the Sea|Ernest Hemingway;The Jungle Book|Rudyard Kipling;The Wind in the Willows|Kenneth Grahame;Anne of Green Gables|L. M. Montgomery;The Picture of Dorian Gray|Oscar Wilde;The Metamorphosis|Franz Kafka;The Odyssey|Homer;Hamlet|William Shakespeare`.split(';').map(s=>s.split('|'));
function facts(table,prompt){return table.map(([name,answer],i)=>[prompt(name),answer,...[1,3,7].map(n=>table[(i+n)%table.length][1])]);}
export const extraTrivia=[...facts(capitals,n=>`What is the capital of ${n}?`),...facts(elements,n=>`What is the chemical symbol for ${n.toLowerCase()}?`),...facts(books,n=>`Who wrote ${n}?`),
 ['What is the sum of the interior angles of a triangle?','180°','90°','270°','360°'],
 ['Which layer of Earth lies between the crust and the core?','Mantle','Atmosphere','Ocean','Ionosphere'],
 ['Which cell structure contains most of a human cell’s DNA?','Nucleus','Ribosome','Cell membrane','Lysosome'],
 ['What is the process of a solid turning directly into gas called?','Sublimation','Condensation','Melting','Freezing'],
 ['Which unit measures electrical resistance?','Ohm','Watt','Volt','Ampere'],
 ['Which unit measures frequency?','Hertz','Joule','Pascal','Newton'],
 ['Which instrument measures atmospheric pressure?','Barometer','Thermometer','Odometer','Speedometer'],
 ['What type of animal is a salamander?','Amphibian','Reptile','Mammal','Fish'],
 ['What type of animal is a shark?','Fish','Mammal','Reptile','Amphibian'],
 ['Which of these is a mammal?','Whale','Trout','Lizard','Frog'],
 ['What is the primary purpose of chlorophyll in plants?','Absorbing light','Storing seeds','Making roots rigid','Transporting pollen'],
 ['Which organ produces bile?','Liver','Heart','Bladder','Spleen'],
 ['What is the longest bone in the human body?','Femur','Tibia','Humerus','Radius'],
 ['What does a seismograph record?','Ground motion','Rainfall','Wind direction','Humidity'],
 ['Which planet rotates on an axis tilted almost sideways?','Uranus','Earth','Mars','Mercury'],
 ['Which is the closest star to Earth?','The Sun','Sirius','Polaris','Proxima Centauri'],
 ['What is the term for animals active mainly at night?','Nocturnal','Aquatic','Herbivorous','Arboreal'],
 ['What is the term for an animal that eats both plants and animals?','Omnivore','Herbivore','Carnivore','Detritivore'],
 ['Which shape has eight sides?','Octagon','Hexagon','Heptagon','Pentagon'],
 ['What is the Roman numeral for 50?','L','C','D','X'],
 ['Which chess piece moves diagonally any number of squares?','Bishop','Rook','Knight','Pawn'],
 ['In tennis, what word represents a score of zero?','Love','Nil','Blank','Duck'],
 ['How many bases form the baseball diamond, including home plate?','4','3','5','6'],
 ['Which sport is associated with a scrum?','Rugby','Cricket','Baseball','Curling'],
 ['What is one stroke over par in golf called?','Bogey','Birdie','Eagle','Ace'],
 ['What is a hole-in-one commonly called in golf?','Ace','Deuce','Birdie','Condor'],
 ['Which country is the birthplace of the ancient Olympic Games?','Greece','Italy','Egypt','France'],
 ['Which board game uses hotels and property deeds?','Monopoly','Clue','Scrabble','Risk'],
 ['What does a musical sharp sign do to a note?','Raises it a semitone','Lowers it a semitone','Makes it twice as long','Makes it silent'],
 ['Which family does the clarinet belong to?','Woodwind','Brass','Percussion','Strings'],
 ['What is the main ingredient in hummus?','Chickpeas','Lentils','Kidney beans','Peanuts'],
 ['Which spice comes from the dried stigmas of a crocus flower?','Saffron','Cinnamon','Clove','Nutmeg'],
 ['Which fruit is dried to make a prune?','Plum','Peach','Apricot','Cherry'],
 ['What is tofu primarily made from?','Soybeans','Rice','Wheat','Milk'],
 ['Which pastry is traditionally used for profiteroles?','Choux pastry','Puff pastry','Shortcrust pastry','Filo pastry'],
 ['What is the main ingredient in traditional sauerkraut?','Cabbage','Cucumber','Carrot','Onion'],
 ['Which country is associated with the traditional dish paella?','Spain','Italy','Greece','Portugal'],
 ['Which food is used to make tahini?','Sesame seeds','Sunflower seeds','Pumpkin seeds','Almonds'],
 ['What is the primary ingredient in polenta?','Cornmeal','Rice flour','Potato starch','Oat flour'],
 ['What is the name of a triangle with three equal sides?','Equilateral','Scalene','Right','Obtuse']
];
export const ladderClues={COLD:'Low in temperature',WARM:'Pleasantly hot',HEAD:'The body part above your neck',TAIL:'An animal’s rear appendage',CAT:'A feline pet',DOG:'A canine pet',HATE:'Dislike intensely',DIVE:'Plunge into water',BOOK:'A bound set of printed pages',POOL:'A place built for swimming',HAND:'The body part at the end of your arm',SAME:'Identical',FIRE:'Burning flames',SIDE:'A lateral surface',MOON:'Earth’s natural satellite',MEAT:'Animal flesh eaten as food',FALL:'Drop downward',TALK:'Speak',SING:'Make music with your voice',MILK:'A dairy drink',BALL:'A round object used in games',MELT:'Turn from solid to liquid',PIG:'A farm animal that oinks',MAN:'An adult male human',FOOD:'Something you eat',BOOT:'Footwear that covers the ankle',RICE:'A grain often served with curry',FACT:'A true statement',MICE:'More than one mouse',WILD:'Not domesticated',BEND:'Make curved',POND:'A small body of still water',GOLD:'A precious yellow metal',TALL:'Having great height',CAKE:'A baked dessert',BONE:'A rigid part of a skeleton',ROAD:'A route for vehicles',COST:'The price of something',BEAT:'A rhythmic pulse'};
