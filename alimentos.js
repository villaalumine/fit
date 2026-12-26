// nombre|kcal|proteína|carbohidratos|grasa (cada 100 g o 100 ml)|medidas caseras en gramos. Valores promedio, aproximados.
const ALIMENTOS=`Pechuga de pollo cocida|165|31|0|3.6|1 pechuga chica:150,1 filet:100
Pata y muslo de pollo sin piel|185|25|0|9|1 presa:120
Milanesa de pollo al horno|210|22|14|7.5|1 mediana:130
Milanesa de carne al horno|225|22|14|9|1 mediana:130
Milanesa de carne frita|290|20|16|18|1 mediana:140
Bife de chorizo cocido|235|26|0|14|1 porción:200
Lomo cocido|200|28|0|9|1 medallón:150
Ojo de bife cocido|270|25|0|19|1 porción:200
Vacío cocido|240|26|0|15|1 porción:180
Asado de tira|330|23|0|26|1 tira:150
Bola de lomo o nalga cocida|185|30|0|6.5|1 bife:130
Peceto cocido|170|29|0|5.5|2 fetas:120
Carne picada magra cocida|215|26|0|12|1 porción:120
Carne picada común cocida|265|24|0|18|1 porción:120
Hamburguesa casera sin pan|240|22|1|16|1 unidad:120
Bondiola de cerdo cocida|270|25|0|18|1 porción:150
Carré o lomo de cerdo cocido|195|28|0|9|1 costillita:120
Matambre de cerdo cocido|280|24|0|20|1 porción:150
Chorizo parrillero|320|17|2|27|1 unidad:100
Morcilla|340|14|5|30|1 unidad:100
Salchicha|290|12|3|26|1 unidad:40
Jamón cocido|120|18|2|4.5|1 feta:20
Jamón crudo|230|28|0.5|13|1 feta:15
Salame|400|23|2|34|3 rodajas:20
Cordero cocido|260|25|0|17|1 porción:150
Merluza cocida|100|21|0|1.5|1 filet:130
Merluza rebozada frita|220|15|14|12|1 filet:140
Salmón cocido|206|22|0|13|1 filet:150
Atún al natural|110|25|0|1|1 lata escurrida:120
Atún en aceite escurrido|190|28|0|8|1 lata escurrida:120
Caballa en lata|190|22|0|11|1 lata escurrida:120
Langostinos cocidos|99|24|0.2|0.3|10 unidades:100
Calamar cocido|105|18|4|1.6|1 porción:120
Rabas|250|14|18|14|1 porción:150
Mejillones cocidos|170|24|7|4.5|1 porción:100
Sushi, promedio|150|6|23|3.5|1 pieza:28
Huevo entero|143|12.6|0.7|9.5|1 unidad:50
Clara de huevo|52|11|0.7|0.2|1 clara:33
Omelette de queso|210|14|1.5|16|1 de dos huevos:140
Tofu firme|140|15|3|8|1 porción:100
Leche entera|61|3.2|4.8|3.3|1 vaso:200,1 taza:250
Leche descremada|36|3.4|5|0.2|1 vaso:200,1 taza:250
Yogur natural entero|61|3.5|4.7|3.3|1 pote:170
Yogur descremado|45|4.2|6|0.2|1 pote:170
Yogur griego natural|97|9|4|5|1 pote:150
Yogur alto en proteínas|62|10|4.5|0.4|1 pote:150
Queso cremoso|300|20|1|24|1 feta:30
Queso port salut light|230|25|2|13|1 feta:30
Muzzarella|290|22|2.2|22|1 feta:30
Queso rallado|400|36|3|28|1 cucharada:8
Queso crema|240|6|4|23|1 cucharada:20
Queso crema light|140|8|5|10|1 cucharada:20
Ricota|155|11|4|10.5|1 porción:80
Queso azul|350|21|2|29|1 trozo:25
Manteca|717|0.9|0.1|81|1 cucharadita:5
Crema de leche|340|2.1|2.8|36|1 cucharada:15
Dulce de leche|315|6|56|7.5|1 cucharada:20
Arroz blanco cocido|130|2.7|28|0.3|1 taza:160,1 pocillo:80
Arroz integral cocido|123|2.7|26|1|1 taza:160
Risotto con queso|170|4.5|24|6|1 plato:280
Fideos cocidos|158|5.8|31|0.9|1 plato:200
Fideos integrales cocidos|149|6|30|1.7|1 plato:200
Ñoquis de papa cocidos|150|3.8|32|0.8|1 plato:220
Ravioles o sorrentinos cocidos|190|8|28|5|1 plato:230
Lasaña de carne|155|9|14|7|1 porción:300
Quinoa cocida|120|4.4|21|1.9|1 taza:170
Polenta cocida|75|1.7|16|0.4|1 plato:250
Cuscús cocido|112|3.8|23|0.2|1 taza:160
Avena|379|13|68|6.5|1/2 taza:40,1 cucharada:10
Granola|450|10|62|17|1/2 taza:50
Copos de maíz sin azúcar|375|7.5|84|0.9|1 taza:30
Pan francés|275|9|56|1.5|1 miñón:50,1 rodaja:25
Pan integral|250|11|43|3.5|1 rebanada:30
Pan lactal blanco|265|8.5|49|3.3|1 rebanada:25
Pan de masa madre|260|9|51|1.5|1 rebanada:50
Pan de hamburguesa|280|9|49|5|1 unidad:60
Pan árabe|275|9|56|1.2|1 unidad:60
Tortilla de trigo para wrap|310|8|51|8|1 unidad:45
Galletitas de agua|430|10|70|12|1 unidad:6
Galletas de arroz|385|8|81|2.8|1 unidad:8
Galletitas dulces rellenas|480|5.5|69|20|1 unidad:12
Medialuna de manteca|400|7|47|20|1 unidad:45
Medialuna de grasa|410|7.5|46|22|1 unidad:35
Factura con crema o dulce|390|6|50|18|1 unidad:65
Bizcochitos de grasa|480|7.5|55|25|1 unidad:7
Tostado de jamón y queso|280|14|28|12.5|1 entero:160
Empanada de carne al horno|265|11|26|13|1 unidad:85
Empanada de jamón y queso|290|11|28|15|1 unidad:80
Pizza de muzzarella|270|11.5|31|11|1 porción:120
Fugazzeta|290|11|30|14|1 porción:140
Tarta de verdura|195|6.5|18|11|1 porción:180
Tarta de jamón y queso|275|11|21|16.5|1 porción:170
Sándwich de miga|270|9|28|13.5|1 triple:75
Choripán|300|12|27|16|1 entero:180
Lomito completo|235|13|18|12.5|1 entero:380
Hamburguesa completa|250|13|20|13|1 entera:280
Papa hervida|87|1.9|20|0.1|1 mediana:150
Papa al horno con aceite|140|2.4|22|4.8|1 porción:180
Papas fritas caseras|290|3.5|37|14.5|1 porción:150
Papas fritas de paquete|536|7|53|34|1 paquete chico:45
Puré de papa con leche y manteca|110|2|16|4.2|1 porción:200
Batata al horno|90|2|21|0.2|1 mediana:150
Choclo|96|3.4|21|1.5|1 unidad:100
Calabaza al horno|45|1.2|11|0.1|1 porción:200
Lentejas cocidas|116|9|20|0.4|1 taza:200
Garbanzos cocidos|164|8.9|27|2.6|1 taza:165
Porotos negros cocidos|132|8.9|24|0.5|1 taza:170
Porotos de soja cocidos|172|18|8.4|9|1 taza:170
Arvejas|81|5.4|14|0.4|1/2 taza:80
Hummus|210|7|15|14|1 cucharada:20
Guiso de lentejas|125|7|14|4.5|1 plato:350
Locro|140|8|14|6|1 plato:350
Hamburguesa de lentejas|170|8|24|5|1 unidad:90
Lechuga|15|1.4|2.9|0.2|1 plato:80
Rúcula|25|2.6|3.7|0.7|1 plato:50
Tomate|18|0.9|3.9|0.2|1 mediano:120
Cherrys|18|0.9|3.9|0.2|10 unidades:120
Cebolla|40|1.1|9.3|0.1|1/2 unidad:60
Zanahoria|41|0.9|9.6|0.2|1 mediana:70
Pepino|15|0.7|3.6|0.1|1/2 unidad:120
Morrón|30|1|6.5|0.3|1/2 unidad:80
Brócoli cocido|35|2.4|7.2|0.4|1 taza:150
Coliflor cocida|24|1.8|4.1|0.5|1 taza:125
Espinaca cocida|23|3|3.8|0.3|1 taza:180
Acelga cocida|20|1.9|4.1|0.1|1 taza:175
Zapallito o zucchini|18|1.2|3.3|0.3|1 unidad:180
Berenjena al horno|35|0.8|8.7|0.2|1/2 unidad:130
Champiñones|22|3.1|3.3|0.3|1 taza:70
Chauchas cocidas|35|1.9|7.9|0.3|1 taza:125
Remolacha cocida|44|1.7|10|0.2|1 mediana:100
Repollo|25|1.3|5.8|0.1|1 plato:90
Espárragos cocidos|22|2.4|4.1|0.2|6 unidades:90
Palta|160|2|8.5|14.7|1/2 unidad:75
Banana|89|1.1|23|0.3|1 mediana:115
Manzana|52|0.3|14|0.2|1 mediana:170
Naranja|47|0.9|12|0.1|1 mediana:150
Mandarina|53|0.8|13|0.3|1 unidad:90
Pera|57|0.4|15|0.1|1 mediana:170
Durazno|39|0.9|9.5|0.3|1 mediano:150
Frutillas|32|0.7|7.7|0.3|1 taza:150
Arándanos|57|0.7|14.5|0.3|1/2 taza:75
Uvas|69|0.7|18|0.2|1 racimo chico:120
Kiwi|61|1.1|15|0.5|1 unidad:75
Ananá|50|0.5|13|0.1|1 rodaja:85
Sandía|30|0.6|7.6|0.2|1 tajada:250
Melón|34|0.8|8.2|0.2|1 tajada:180
Ciruela|46|0.7|11.4|0.3|1 unidad:65
Limón exprimido|22|0.4|6.9|0.2|1 unidad:40
Pasas de uva|299|3.1|79|0.5|1 cucharada:12
Almendras|579|21|22|50|10 unidades:12,1 puñado:28
Nueces|654|15|14|65|1 entera:8,1 puñado:28
Castañas de cajú|553|18|30|44|1 puñado:28
Maní|567|26|16|49|1 puñado:28
Mantequilla de maní|590|25|20|50|1 cucharada:16
Semillas de chía|486|17|42|31|1 cucharada:12
Semillas de girasol|584|21|20|51|1 cucharada:10
Aceitunas|145|1|3.8|15|5 unidades:20
Aceite de oliva|884|0|0|100|1 cucharada:13,1 cucharadita:5
Aceite de girasol|884|0|0|100|1 cucharada:13,1 cucharadita:5
Mayonesa|680|1|1|75|1 cucharada:14
Mayonesa light|300|0.8|8|30|1 cucharada:14
Kétchup|110|1.2|26|0.2|1 cucharada:15
Mostaza|66|4.4|5.8|3.3|1 cucharadita:5
Salsa de soja|60|8|5.5|0.1|1 cucharada:15
Chimichurri|330|1|5|34|1 cucharada:15
Salsa de tomate|45|1.4|7.5|1.3|1 cucharón:90
Salsa boloñesa|105|7|6|6|1 cucharón:100
Salsa blanca|125|3.8|9.5|8|1 cucharón:90
Azúcar|387|0|100|0|1 cucharadita:5
Miel|304|0.3|82|0|1 cucharada:21
Mermelada|250|0.4|62|0.1|1 cucharada:20
Mermelada light|110|0.5|26|0.2|1 cucharada:20
Chocolate con leche|535|7.6|59|30|1 barrita:25
Chocolate 70 por ciento|598|7.8|46|43|2 cuadraditos:20
Alfajor de chocolate|420|5|61|17|1 unidad:55
Alfajor de maicena|430|5|62|18|1 unidad:50
Helado de crema|207|3.5|24|11|1 bocha:70
Flan casero|150|5|23|4.5|1 porción:130
Budín o torta simple|380|5.5|52|17|1 porción:70
Cheesecake|320|5.5|26|22|1 porción:120
Tiramisú|290|5|28|17|1 porción:130
Barrita de cereal|400|6|70|11|1 unidad:23
Barra de proteína|360|33|35|11|1 unidad:45
Proteína en polvo (whey)|390|78|8|6|1 medida:30
Creatina|0|0|0|0|1 medida:5
Mate amargo o té|1|0|0.2|0|1 taza:200
Café negro|2|0.1|0|0|1 pocillo:80,1 taza:200
Café con leche|38|2|3|2|1 taza:250
Cortado|20|1.1|1.6|1|1 jarrito:90
Capuchino|45|2.5|4|2.2|1 taza:220
Gaseosa común|42|0|10.6|0|1 vaso:200,1 lata:354
Gaseosa sin azúcar|0|0|0|0|1 vaso:200,1 lata:354
Jugo de naranja exprimido|45|0.7|10.4|0.2|1 vaso:200
Agua saborizada común|25|0|6|0|1 vaso:200
Bebida isotónica|25|0|6|0|1 botella:500
Bebida energizante|45|0|11|0|1 lata:250
Cerveza rubia|43|0.5|3.6|0|1 lata:473,1 vaso:300
Cerveza IPA|60|0.6|5|0|1 pinta:473
Vino tinto|85|0.1|2.6|0|1 copa:150
Vino blanco|82|0.1|2.6|0|1 copa:150
Espumante|80|0.2|2|0|1 copa:125
Fernet con cola|85|0|9|0|1 vaso:350
Gin tonic|75|0|6|0|1 copa:300
Aperol spritz|75|0|8|0|1 copa:250
Whisky, vodka o gin solo|235|0|0|0|1 medida:50
Caldo o sopa de verduras|30|1|5|0.6|1 plato:300
Ensalada César con pollo|150|11|6|9.5|1 plato:300
Ensalada rusa|140|2.3|13|8.8|1 porción:150
Tortilla de papas|175|6|14|10.5|1 porción:180
Revuelto de verduras con huevo|110|7|4|7.5|1 plato:220
Wok de pollo y verduras|115|10|8|4.8|1 plato:350
Chow mein|150|7|20|5|1 plato:350
Poke de salmón|145|8|17|5|1 bowl:400
Taco de carne|215|11|20|10.5|1 unidad:110
Burrito|205|9|24|8|1 unidad:280`.split('\n').map((l,i)=>{const[n,k,p,c,g,u]=l.split('|');return{id:'b:'+n,n,k:+k,p:+p,c:+c,g:+g,u:u.split(',').map(x=>{const j=x.lastIndexOf(':');return[x.slice(0,j),+x.slice(j+1)]})}});
const CARDIO=[['Caminata tranquila',3],['Caminata rápida',4.3],['Trote',7],['Correr',9.8],['Bicicleta suave',4],['Bicicleta fuerte',8],['Bici fija o spinning',7],['Natación',6],['Fútbol',7],['Pádel',6],['Tenis',7.3],['Elíptico',5],['Remo',7],['Funcional o HIIT',8],['Boxeo',7.8],['Yoga',2.5],['Pilates',3],['Surf',3],['Baile',5]];
const FUERZA=['Sentadilla','Sentadilla con copa','Prensa de piernas','Estocadas','Peso muerto','Peso muerto rumano','Hip thrust','Camilla isquiotibial','Sillón de cuádriceps','Gemelos','Press de banca','Press inclinado','Press con mancuernas','Flexiones de brazos','Aperturas','Fondos en paralelas','Dominadas','Jalón al pecho','Remo con barra','Remo con mancuerna','Remo en polea','Press militar','Press de hombros','Vuelos laterales','Curl de bíceps','Curl martillo','Extensión de tríceps','Tríceps en polea','Abdominales','Plancha'];
