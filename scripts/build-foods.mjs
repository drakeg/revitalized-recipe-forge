// Rebuilds src/lib/nutrition/foods.js from the USDA National Nutrient Database, Standard Reference 28 (public domain).
// Usage: node scripts/build-foods.mjs <folder with FOOD_DES.txt, NUT_DATA.txt and WEIGHT.txt>
//
// Each row: names | USDA number | measures | variants
//   measures: cup, each, slice, can (drained grams per labeled gram). A number is grams; text picks a USDA household measure.
//             leaf and bunch are for greens, pack is a can or package with no size given. "cup" is found automatically when USDA lists one.
//   variants: text to look for in the ingredient line => a closer USDA number. First match wins.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LOW = 'no.salt|unsalted|low.sodium|less.sodium|reduced.sodium';
const COOKED = 'cooked|rotisserie|leftover|roasted';
const SPEC = `
butter | 1145 | | ^(?!.*unsalted).*\\bsalted=>1001
margarine | 4610
olive oil | 4053
vegetable oil/canola oil/oil/corn oil/sunflower oil/neutral oil | 4582
peanut oil | 4042
sesame oil | 4058
coconut oil | 4047
shortening | 4615
lard/bacon fat/bacon grease/bacon drippings | 4002
cooking spray/nonstick spray | 4679 | each=0.3
mayonnaise/mayo | 4025 | | light|reduced|low.fat=>4641
milk | 1077 | | skim|nonfat|fat.free=>1085; 1%|low.?fat=>1082; 2%|reduced.fat=>1079
buttermilk | 1088
evaporated milk | 1096 | pack=369 | skim|nonfat|fat.free=>1097
condensed milk/sweetened condensed milk | 1095 | pack=397
coconut milk | 12118
heavy cream/whipping cream/cream | 1053 | cup=1 cup, fluid
half and half | 1049
sour cream | 1056 | | light|reduced|low.?fat=>1178
cream cheese | 1017 | each=227; pack=227 | light|reduced|low.?fat|neufchatel=>43274
yogurt/whole milk yogurt | 1116 | | greek=>1256; nonfat|fat.free|skim=>1118
egg | 1123 | each=1 large
egg white | 1124 | each=1 large
egg yolk | 1125 | each=1 large
cheddar/cheddar cheese/cheese | 1009 | cup=1 cup, shredded; slice=1 slice (1 oz) | light|reduced|low.?fat=>1260
american cheese/velveeta | 1042 | slice=21
swiss cheese/swiss | 1040 | cup=1 cup, shredded; slice=1 slice (1 oz)
gruyere/gruyere cheese | 1023 | cup=1 cup, shredded; slice=1 slice (1 oz)
provolone/provolone cheese | 1035 | cup=113; slice=1 slice (1 oz)
mozzarella/mozzarella cheese/whole milk mozzarella | 1026 | cup=1 cup, shredded; slice=28 | part.skim|low.?fat=>1029
monterey jack/jack cheese/pepper jack | 1025 | cup=1 cup, shredded; slice=28
parmesan/parmesan cheese/romano/romano cheese | 1032
blue cheese/gorgonzola/roquefort | 1004
feta/feta cheese | 1019
ricotta/ricotta cheese/whole milk ricotta | 1036 | cup=1 cup | part.skim|low.?fat=>1037
cottage cheese | 1012 | cup=1 cup, small | low.?fat|2%|1%=>1015
flour/bread flour/cake flour/wheat flour/white flour | 20081 | | whole.wheat|whole.grain=>20080; self.rising=>20082
cornmeal | 20020 | | degermed=>20022
cornstarch/corn starch | 20027
rice | 20044 | | cooked=>20045; brown=>20040
quinoa | 20035
barley | 20005
oat/rolled oat/oatmeal | 8120
pasta/spaghetti/macaroni/penne/linguine/fettuccine/rigatoni/elbow macaroni/lasagna noodle | 20120 | cup=100
egg noodle/noodle | 20109
bread crumb/breadcrumb/cracker meal | 18079
panko/panko bread crumb/panko crumb/panko breadcrumb | 18079 | cup=60
bread/toast/sandwich bread | 18069 | cup=1 cup, cubes; slice=29; each=29 | whole.wheat|whole.grain=>18075; rye=>18060
baguette/french bread/italian bread/sourdough | 18029 | slice=28; cup=35
hamburger bun/bun/hot dog bun/sesame bun/burger bun | 18350 | each=1 roll | whole.wheat|whole.grain|multigrain=>28377
roll/dinner roll/hoagie roll/kaiser roll/sub roll | 18349 | each=1 roll
english muffin | 18258 | each=1 muffin
corn tortilla | 18363 | each=1 tortilla
tortilla/flour tortilla | 18364 | each=1 tortilla
saltine/saltine cracker | 18228 | each=3; cup=70
cracker/ritz cracker/butter cracker | 18229 | each=1 cracker, round; cup=1 cup crushed
graham cracker/graham cracker crumb | 18173 | each=14; cup=1 cup, crushed
pie crust/pie shell | 18948 | each=1 pie crust
baking soda | 18372
baking powder | 18369
yeast | 18375 | each=1 packet; pack=1 packet
sugar/granulated sugar/white sugar | 19335
brown sugar | 19334 | cup=1 cup packed
powdered sugar/confectioners sugar/icing sugar | 19336 | cup=1 cup unsifted
honey | 19296
molasses | 19304
maple syrup | 19353 | cup=1 cup
corn syrup | 19350 | cup=1 cup | dark=>19349
cocoa/cocoa powder/unsweetened cocoa powder | 19165
chocolate chip/semisweet chocolate/chocolate | 19080 | cup=1 cup chips
vanilla/vanilla extract | 2050
gelatin | 19177 | each=1 envelope; pack=1 envelope; cup=112
marshmallow | 19116 | each=1 regular
ice cream/vanilla ice cream | 19095 | cup=132 | light=>19088
jam/preserve/jelly/grape jelly/strawberry jam/raspberry jam/blueberry jam/blackberry jam/apricot jam/apricot preserve/peach preserve/strawberry preserve/raspberry preserve | 19297 | cup=320
ground beef/hamburger/hamburger meat/ground chuck/ground round | 23572 | | 97%=>23477; 95%|96%=>23557; 93%|94%=>23472; 90%|92%=>23562; 85%=>23567; 70%|73%|75%=>13498
beef chuck/chuck roast/pot roast/stew beef/stew meat/stewing beef/beef stew meat/beef | 23093
sirloin/top sirloin/sirloin steak/steak | 13931 | each=227
beef brisket/brisket | 13023
corned beef | 13346
ground pork | 10219
pork chop | 10062 | each=1 chop | bone.in=>10036
pork shoulder/pork butt/boston butt | 10070
pork tenderloin | 10060
pork loin | 10062
sparerib/pork rib/rib | 10088
bacon | 10123 | slice=1 slice raw; each=1 slice raw
turkey bacon | 7254 | slice=1 slice 12 oz; each=1 slice 12 oz
ham | 7029 | slice=1 slice; cup=140; each=
italian sausage/sausage/pork sausage | 7036 | each=1 link, 4
hot dog/frankfurter | 7022 | each=1 frank
chicken breast | 5062 | each=1 piece; cup=140 | ${COOKED}=>5064
chicken/chicken meat | 5011 | cup=140 | ${COOKED}=>5013
chicken thigh | 5091 | each=1 thigh
ground chicken | 5332
ground turkey | 5665
turkey breast/turkey | 5219 | cup=140
clam/clam strip | 15157 | cup=1 cup; each=1 medium
shrimp | 15149 | each=1 medium; cup=145 | cooked=>15271
lobster/lobster meat | 15147 | each=1 lobster; cup=145 | cooked=>15148
crab/crabmeat/crab meat/lump crab meat | 15139 | cup=135
cod | 15015 | each=1 fillet
haddock | 15033 | each=1 fillet
flounder/sole | 15028 | each=1 fillet
salmon | 15076 | each=170; can=0.75; pack=315 | \\bcans?\\b|canned=>15260
catfish | 15010 | each=1 fillet
tuna | 15121 | cup=1 cup, solid; can=0.8; pack=1 can
oyster | 15167 | each=14; cup=1 cup
onion/yellow onion/white onion/red onion/sweet onion | 11282 | cup=1 cup, chopped; each=1 medium; lg=1 large; sm=70; slice=1 slice, medium
green onion/scallion/spring onion | 11291 | each=1 medium; bunch=100
shallot | 11677 | each=30
leek | 11246 | each=1 leek
garlic/garlic clove | 11215 | each=1 clove; slice=1 clove
celery/celery stalk/celery rib | 11143 | each=1 stalk, medium; bunch=400
carrot | 11124 | each=1 medium; lg=1 large; sm=1 small
bell pepper/green pepper/red pepper/green bell pepper/red bell pepper/sweet pepper | 11333 | cup=1 cup, chopped; each=1 medium; lg=1 large
jalapeno | 11979 | each=1 pepper
green chile/green chili/hatch chile | 11980 | each=45
mushroom | 11260 | each=1 medium; lg=1 large
tomato | 11529 | cup=1 cup, chopped; each=1 medium; lg=1 large; slice=1 slice, medium; pack=411 | crushed=>11693; ${LOW}=>11885; \\bcans?\\b|canned|diced tomatoes with=>11531
cherry tomato/grape tomato | 11529 | cup=1 cup cherry; each=1 cherry
tomato sauce | 11549 | | ${LOW}=>43217
tomato puree | 11547
tomato paste | 11546 | cup=1 cup
potato/russet potato/red potato/yukon gold potato | 11352 | cup=150; each=1 Potato medium; lg=1 Potato large; sm=1 Potato small
sweet potato | 11507 | each=1 sweetpotato
lettuce/iceberg lettuce/iceberg/butter lettuce/bibb lettuce | 11252 | cup=1 cup shredded; each=1 head, medium; slice=1 leaf, medium; leaf=1 leaf, medium
romaine/romaine lettuce | 11251 | each=1 head; leaf=1 leaf inner
watercress | 11591
spinach | 11457 | cup=1 cup; bunch=1 bunch; leaf=1 leaf
cabbage/green cabbage | 11109 | each=1 head, medium; leaf=1 leaf, medium
corn/corn kernel/cream style corn/creamed corn/sweet corn | 11167 | each=1 ear, medium | frozen=>11178; cream.style|creamed=>11174
pea/green pea | 11304 | | frozen=>11312
green bean | 11052
broccoli | 11090 | cup=1 cup chopped; each=1 bunch
cauliflower | 11135 | each=1 head medium
zucchini | 11477 | each=1 medium
eggplant | 11209 | each=458
cucumber | 11205 | cup=104; each=1 cucumber
okra | 11278
kale | 11233
collard green/collard | 11161
turnip | 11564 | each=1 medium
beet | 11080 | each=1 beet
pumpkin/pumpkin puree/canned pumpkin | 11424
pickle/dill pickle | 11937 | cup=1 cup, chopped; slice=1 slice; each=65
relish/pickle relish/sweet pickle relish | 11945 | cup=1 cup
olive/black olive | 9193 | each=1 large
caper | 2054
parsley | 11297 | each=1; bunch=40
cilantro | 11165 | bunch=40
chive | 11156
basil | 2044 | each=0.5; leaf=0.5; bunch=40 | dried=>2003
dill | 2045
ginger/fresh ginger/ginger root | 11216 | cup=96
ground ginger | 2021
lemon | 9150 | each=1 fruit (2-1/8; slice=1 wedge
lemon juice | 9152 | each=1 lemon
lemon zest/lemon peel/lemon rind/lime zest/orange zest/orange peel | 9156 | each=6
lime juice | 9160 | each=1 lime
orange | 9200 | each=1 fruit
orange juice | 9206
apple | 9003 | cup=1 cup, quart; each=1 medium; lg=1 large; sm=1 small
banana | 9040 | cup=1 cup, mashed; each=1 medium
strawberry | 9316 | cup=1 cup, sliced; each=1 medium
blueberry | 9050
raspberry | 9302
cherry | 9063 | each=8
peach | 9236 | each=1 medium | heavy.syrup=>9241; light.syrup=>9240; \\bcans?\\b|canned=>9238
pineapple | 9266 | | \\bcans?\\b|canned|crushed=>9268
cranberry | 9078 | cup=1 cup, whole
raisin | 9298 | cup=1 cup (not
avocado | 9037 | cup=1 cup, cubes; each=1 avocado
almond | 12061 | cup=1 cup, sliced
pecan | 12142
walnut | 12155 | cup=1 cup, chopped
peanut | 16087
peanut butter | 16098 | cup=1 cup
coconut/shredded coconut | 12179 | cup=93
sesame seed | 12023
black bean | 16015 | can=0.58; pack=254 | dried|\\bdry\\b=>16014; \\bcans?\\b|canned=>16345
navy bean/white bean/cannellini bean/great northern bean | 16038 | can=0.58; pack=254 | dried|\\bdry\\b=>16037; ${LOW}=>16038; \\bcans?\\b|canned=>16345
pinto bean | 16043 | can=0.58; pack=254 | dried|\\bdry\\b=>16042; ${LOW}=>16043; \\bcans?\\b|canned=>16345
kidney bean/red bean | 16033 | can=0.58; pack=254 | dried|\\bdry\\b=>16032; ${LOW}=>16033; \\bcans?\\b|canned=>16335
chickpea/garbanzo bean | 16057 | can=0.58; pack=254 | dried|\\bdry\\b=>16056; ${LOW}=>16057; \\bcans?\\b|canned=>16359
lentil | 16069
beef broth/beef stock/beef bouillon | 6008 | | ${LOW}=>6188
chicken broth/chicken stock/broth/stock | 6194 | | ${LOW}=>6183
vegetable broth/vegetable stock | 6615
cream of mushroom soup | 6043 | cup=252; pack=305
cream of chicken soup | 6016 | cup=252; pack=305
ketchup/catsup | 11935 | cup=1 cup
mustard/yellow mustard/dijon mustard/dijon | 2046 | cup=1 cup
dry mustard/mustard powder/ground mustard | 2024
worcestershire/worcestershire sauce | 6971 | cup=1 cup
soy sauce | 16123 | | ${LOW}=>16424
hot sauce/hot pepper sauce/tabasco | 6168
barbecue sauce/bbq sauce | 6150 | cup=1 cup
salsa | 6164 | cup=1 cup
horseradish | 2055
vinegar/cider vinegar/apple cider vinegar/white vinegar/rice vinegar/malt vinegar | 2048
red wine vinegar/wine vinegar/white wine vinegar/sherry vinegar/champagne vinegar | 2068
salt/kosher salt/sea salt/table salt | 2047 | cup=1 cup
pepper/black pepper/white pepper/ground pepper | 2030
paprika | 2028
cayenne/cayenne pepper/red pepper flake | 2031
chili powder | 2009
cumin | 2014
garlic powder | 2020
onion powder | 2026
oregano | 2027 | cup=48
thyme | 2042 | cup=48 | fresh=>2049
rosemary | 2036 | cup=53
sage | 2038 | cup=34
bay leaf/bay | 2004 | each=0.2; slice=0.2
cinnamon | 2010
nutmeg | 2025
clove/ground clove | 2011 | each=0.1
allspice | 2001
celery seed | 2007
cream of tartar | 18373
white wine/wine | 14106 | cup=235
red wine | 14096 | cup=235
beer | 14003 | cup=237; each=1 can; pack=1 can
coffee | 14209 | cup=1 cup | instant|espresso powder=>14214
water/ice/ice water | 14555 | cup=1 cup
ghee/clarified butter | 1003
grapeseed oil | 4517
soybean oil | 4044
miracle whip | 4018 | cup=1 cup
ranch dressing/ranch | 4639 | | fat.free|nonfat=>4638; light|reduced|low.?fat=>4640
italian dressing | 4114 | cup=1 cup | light|reduced|low.?fat=>4021
thousand island dressing/thousand island | 4017 | cup=1 cup | light|reduced|low.?fat=>4023
russian dressing | 4015 | cup=1 cup
french dressing | 4120 | cup=1 cup | light|reduced|low.?fat=>4020
blue cheese dressing | 4539 | cup=1 cup
chocolate milk | 1102 | | low.?fat|1%=>1104; reduced.fat|2%=>1103
goat milk | 1106
powdered milk/dry milk/milk powder/dry milk powder | 1090 | cup=1 cup | skim|non.?fat|fat.free|instant=>1092
malted milk powder/malted milk | 14311 | cup=112
soy milk/soymilk | 16120
almond milk | 14091 | cup=1 cup | sweetened vanilla|vanilla=>14016
coconut cream | 12115
cream of coconut | 12116
light cream/table cream/coffee cream | 1050
whipped cream | 1053 | cup=1 cup, whipped
whipped topping/cool whip | 1073 | cup=1 cup; pack=227
eggnog | 1057
egg substitute/egg beater | 1226 | cup=1 cup
neufchatel/neufchatel cheese | 43274 | cup=232; each=227; pack=227
colby/colby cheese/colby jack/colby jack cheese | 1011 | cup=1 cup, shredded; slice=1 slice (1 oz)
muenster/muenster cheese | 1030 | cup=1 cup, shredded; slice=1 slice (1 oz)
fontina/fontina cheese | 1020 | cup=1 cup, shredded; slice=1 slice (1 oz)
gouda/gouda cheese | 1022 | cup=113; slice=28
edam/edam cheese | 1018 | cup=113; slice=28
brie/brie cheese | 1006 | cup=1 cup, sliced
camembert/camembert cheese | 1007
limburger/limburger cheese | 1024
goat cheese/chevre | 1159 | cup=224
cheez whiz | 1188 | cup=264
rice flour | 20061 | | brown=>20090
bulgur/bulgur wheat | 20012 | | cooked=>20013
couscous | 20028
wheat germ | 20078
tapioca/pearl tapioca/tapioca pearl/minute tapioca/instant tapioca | 20068
grits/corn grits/hominy grits | 8090 | cup=1 cup
hominy | 20030
rice noodle/rice stick | 20133
soba/soba noodle | 20114
chow mein noodle | 20113 | cup=56
wonton wrapper/wonton skin | 18368 | each=1 wrapper, wonton
egg roll wrapper/egg roll skin | 18368 | each=1 wrapper, eggroll
phyllo/phyllo dough/filo dough/phyllo sheet/phyllo pastry | 18338 | each=1 sheet dough
puff pastry/puff pastry sheet | 18337 | each=245
pita/pita bread | 18041 | each=1 pita, large; sm=1 pita, small | whole.wheat=>18042
raisin bread | 18047 | slice=1 slice; each=1 slice; lg=1 slice, large
pumpernickel/pumpernickel bread | 18044 | slice=1 slice, regular; each=1 slice, regular
croissant | 18239 | each=1 croissant, medium; lg=1 croissant, large; sm=1 croissant, small
biscuit/refrigerated biscuit/biscuit dough | 18014 | each=1 biscuit; pack=1 package
biscuit mix/baking mix/bisquick | 18010 | cup=1 cup, purchased
pancake mix | 18289 | cup=1 cup, poured
cornbread/corn bread | 18024 | each=1 piece; slice=1 piece
cornbread mix/corn muffin mix/corn bread mix | 18022 | each=1 package; pack=1 package
stuffing mix/bread stuffing mix/herb stuffing mix | 18081 | each=1 package; pack=1 package
crouton | 18242 | cup=1 cup | seasoned=>18243
taco shell | 18360 | each=1 medium
matzo/matzoh | 18217 | each=1 matzo
matzo meal/matzoh meal | 18217 | cup=116
oyster cracker | 18228 | cup=45; each=1
melba toast | 18220 | each=1 piece; cup=1 cup pieces
corn flake/cornflake/corn flake cereal | 8020 | cup=1 cup
corn flake crumb/cornflake crumb/crushed corn flake/crushed cornflake | 8020 | cup=100
crisp rice cereal/crispy rice cereal/rice krispy/rice krispies | 8025 | cup=1 cup
potato chip | 19411 | pack=1 bag
tortilla chip/corn chip | 19056 | pack=1 bag
pretzel | 19047 | each=10 twists
vanilla wafer/nilla wafer/vanilla wafer crumb | 18212 | each=1 medium; cup=1 cup, crumbs
gingersnap/ginger snap/gingersnap cookie | 18172 | each=1 cookie
ladyfinger/lady finger | 18423 | each=1 ladyfinger
chocolate wafer/chocolate wafer cookie/chocolate wafer crumb | 18157 | each=1 wafer; cup=1 cup, crumbs
chocolate sandwich cookie/oreo/oreo cookie | 18166 | each=3 cookie
chocolate syrup | 14181 | cup=1 cup
hot fudge/fudge sauce/hot fudge sauce/fudge topping | 19348 | cup=1 cup
pancake syrup/table syrup | 19129 | cup=1 cup
unsweetened chocolate/baking chocolate/unsweetened baking chocolate | 19078 | each=1 oz square
milk chocolate/milk chocolate chip | 19120 | cup=1 cup chips
white chocolate/white chocolate chip | 19087 | cup=1 cup chips
caramel/caramel candy/soft caramel | 19074 | each=1 piece
marmalade/orange marmalade | 19303 | cup=1 cup
vanilla pudding mix/vanilla instant pudding mix/instant vanilla pudding mix/instant pudding mix | 19202 | each=1 package; pack=1 package
chocolate pudding mix/chocolate instant pudding mix/instant chocolate pudding mix | 19184 | each=1 package; pack=1 package
jello/jell o/flavored gelatin/lemon gelatin/lime gelatin/cherry gelatin/orange gelatin/strawberry gelatin/raspberry gelatin/lemon jello/lime jello/cherry jello/orange jello/strawberry jello/raspberry jello/lemon jell o/lime jell o/cherry jell o/orange jell o/strawberry jell o/raspberry jell o | 19172 | each=1 package; pack=1 package | diet|sugar.free=>19175
chocolate cake mix/devils food cake mix/devil food cake mix | 18097 | each=1 package; pack=1 package
beef short rib/short rib | 13147
flank steak | 13970 | each=1 steak
skirt steak | 23217 | each=1 steak
ribeye/rib eye/ribeye steak/rib eye steak | 23201 | each=1 steak
filet mignon/beef tenderloin/beef tenderloin steak/tenderloin steak | 13917 | each=1 steak
top round/top round steak/round steak/london broil | 13891
bottom round/bottom round steak/bottom round roast/rump roast | 13868
beef liver/calf liver/liver | 13325
chicken liver | 5027 | each=1 liver
beef tongue | 13339
beef tripe/tripe | 13341
dried beef/chipped beef | 13350 | slice=10 slices; each=10 slices
corned beef hash | 22908 | cup=1 cup
ground lamb | 17224
lamb/lamb stew meat/lamb shoulder/leg of lamb/lamb leg | 17230
ground veal | 17142
veal/veal cutlet/veal scallopini | 17094
duck | 5139 | each=1268
venison/deer meat/ground venison | 17164
bison/ground bison/buffalo meat | 17156
pork belly | 10005
salt pork | 10165
canadian bacon | 10130 | slice=2 slices; each=2 slices
salami/hard salami/genoa salami | 7068 | slice=1 slice; each=1 slice
pepperoni | 7057 | slice=1 piece; each=1 piece
bologna | 7007 | slice=1 slice; each=1 slice
chorizo/chorizo sausage | 7019 | each=1 link
polish sausage/kielbasa | 7059 | each=1 sausage
smoked sausage/smoked link sausage | 7074 | each=1 link (4
turkey sausage | 7919 | each=28
spam/luncheon meat | 7045 | slice=1 slice; pack=340
halibut | 15036 | each=.5 fillet
trout/rainbow trout | 15114 | each=1 fillet
tilapia | 15261 | each=1 fillet
perch/ocean perch/lake perch | 15060 | each=1 fillet
pollock | 15066 | each=1 fillet
swordfish/swordfish steak | 15110 | each=1 piece
snapper/red snapper | 15101 | each=1 fillet
whitefish | 15130 | each=1 fillet
whiting | 15132 | each=1 fillet
grouper | 15031 | each=1 fillet
mahi mahi/mahimahi | 15023 | each=1 fillet
smelt | 15099
scallop/sea scallop/bay scallop | 15172
mussel | 15164 | each=1 medium; lg=1 large; sm=1 small
squid/calamari | 15175
crawfish/crayfish/crawfish tail | 15145
anchovy/anchovy fillet | 15002 | each=1 anchovy; pack=1 can
sardine | 15088 | each=1 small; pack=1 can
clam juice | 15162 | cup=1 cup
poblano/poblano pepper | 11333 | cup=1 cup, chopped; each=64
serrano/serrano pepper/serrano chile | 11977 | each=1 pepper
plum tomato/roma tomato | 11529 | cup=1 cup, chopped; each=62; pack=411 | crushed=>11693; ${LOW}=>11885; \\bcans?\\b|canned=>11531
green tomato | 11527 | each=1 medium; lg=1 large; sm=1 small; slice=1 slice
stewed tomato | 11533 | pack=411
sun dried tomato/sundried tomato | 11955 | each=1 piece | \\boil\\b=>11956
tomato juice | 11540 | | ${LOW}=>11886
vegetable juice/vegetable juice cocktail/v8 | 11578
mixed green/salad green/spring mix/mesclun/baby green/leaf lettuce/green leaf lettuce/red leaf lettuce | 11253 | cup=1 cup shredded; each=1 head; leaf=1 leaf inner
arugula | 11959 | leaf=1 leaf
endive | 11213
mustard green | 11270
turnip green | 11568
swiss chard/chard | 11147 | leaf=1 leaf
red cabbage | 11112 | cup=1 cup, shredded; each=1 head, medium; leaf=1 leaf
savoy cabbage | 11114
napa cabbage/chinese cabbage | 11119
bok choy | 11116 | each=1 head; leaf=1 leaf
sauerkraut | 11439 | cup=1 cup
brussels sprout/brussel sprout | 11098 | each=1 sprout
asparagus/asparagus spear | 11011 | each=1 spear, medium; lg=1 spear, large; sm=1 spear, small; bunch=450 | \\bcans?\\b|canned=>11015
radish | 11429 | each=1 medium; lg=1 large; sm=1 small; slice=1 slice
parsnip | 11298
rutabaga | 11435 | each=1 medium; lg=1 large; sm=1 small
celeriac/celery root | 11141
fennel/fennel bulb | 11957 | each=1 bulb
yellow squash/summer squash | 11641 | each=1 medium; lg=1 large; sm=1 small
butternut squash | 11485
acorn squash | 11482 | each=1 squash
spaghetti squash | 11492
bean sprout/mung bean sprout | 11043
water chestnut | 11590 | each=4 water; pack=140
bamboo shoot | 11028 | cup=1 cup
pimento/pimiento | 11943 | cup=1 cup; slice=1 slice; each=1 pimiento
green olive/stuffed olive/spanish olive/pimento stuffed olive/pimiento stuffed olive | 9195 | each=1 olive; cup=134
sweet pickle/bread and butter pickle/gherkin | 11940 | cup=1 cup, chopped; slice=7; each=1 large Gherkin
hash brown/hash brown potato/shredded hash brown | 11390 | cup=.5 cup
french fry/french fried potato | 11408 | each=10 strips
tater tot/potato puff | 11398 | each=10 pieces; cup=1 cup
instant potato/instant potato flake/potato flake/instant mashed potato | 11378 | cup=1 cup
lima bean/butter bean | 11038 | cup=1 cup; can=0.58; pack=254 | frozen=>11037
black eyed pea | 16063 | can=0.58; pack=254 | dried|\\bdry\\b=>16062; frozen=>11195
split pea | 16085
refried bean | 16103 | pack=1 can | fat.free=>16172
baked bean | 16006 | pack=454
edamame | 11450
tofu/tofu cube | 16126 | each=397; pack=397 | soft|silken=>16127; extra.firm=>16159
miso/miso paste | 16112
hummus | 16158 | cup=1 cup
tahini/tahini paste | 12166
mint | 2065 | leaf=2 leaves; bunch=40
lime | 9159 | each=1 fruit; slice=8
grapefruit | 9111 | each=.5 medium
grape/seedless grape | 9132 | each=10 grapes
pear | 9252 | cup=1 cup, slices; each=1 medium; lg=1 large; sm=1 small
plum | 9279 | each=1 fruit
mango | 9176 | each=1 fruit
blackberry | 9042
rhubarb | 9307 | each=1 stalk
applesauce/apple sauce | 9019 | cup=1 cup | (?<!un)sweetened=>9020
apple juice/apple cider/sweet cider | 9016
pineapple juice | 9273
grape juice | 9130
cranberry sauce | 9081 | cup=1 cup; slice=1 slice; pack=397
dried cranberry/craisin | 9079
dried apricot | 9032
dried cherry | 9044
dried currant/currant | 9085
dried fig | 9094 | each=1 fig
date/medjool date | 9087 | each=1 date
prune/dried plum | 9291 | each=1 prune
maraschino cherry | 9328 | each=1 cherry
mandarin orange/mandarin orange segment | 9220 | cup=1 cup
fruit cocktail | 9097 | cup=1 cup; pack=425
cherry pie filling | 19314 | cup=262; pack=1 can
apple pie filling | 19312 | cup=262; pack=1 can
blueberry pie filling | 44158 | cup=1 cup; pack=595
cashew | 12085 | cup=1 cup
pistachio | 12151 | each=1 kernel
hazelnut/filbert | 12120 | cup=1 cup, chopped; each=10 nuts
macadamia/macadamia nut | 12131 | cup=1 cup
pine nut/pignoli | 12147 | cup=1 cup
mixed nut | 12135 | cup=1 cup
almond butter | 12195 | cup=1 cup
sunflower seed | 12036 | cup=140
pumpkin seed/pepita | 12014
flaxseed/flax seed | 12220 | cup=1 cup, whole
beef consomme/consomme | 6032 | cup=.5 cup; pack=1 can
cream of celery soup | 6010 | cup=.5 cup; pack=1 can
cheddar cheese soup/cheddar soup/cheese soup | 6011 | cup=.5 cup; pack=305
tomato soup | 6159 | cup=248; pack=305
french onion soup/onion soup | 6045 | cup=.5 cup; pack=1 can
onion soup mix/dry onion soup mix/dry onion soup | 6094 | cup=120; each=1 packet; pack=1 packet
beef gravy/brown gravy/gravy | 6116 | cup=1 cup; pack=1 can
chicken gravy/turkey gravy | 6119 | cup=1 cup; pack=1 jar 12
mushroom gravy | 6121 | cup=1 cup; pack=1 can
marinara/marinara sauce/spaghetti sauce/pasta sauce | 6931 | cup=264; pack=680
pizza sauce | 6152 | cup=.25 cup
enchilada sauce | 6599 | cup=.25 cup; pack=283
pesto/pesto sauce/basil pesto | 6626 | cup=.25 cup
cocktail sauce | 27051 | cup=.25 cup
steak sauce | 27048 | cup=272
teriyaki sauce | 6112 | cup=1 cup
hoisin/hoisin sauce | 6175 | cup=256
oyster sauce | 6176 | cup=288
fish sauce | 6179 | cup=288
balsamic vinegar/balsamic | 2069 | cup=1 cup
turmeric | 2043
curry powder | 2015
poultry seasoning | 2034
pumpkin pie spice | 2035
marjoram | 2023
tarragon | 2041
mace | 2022
coriander/ground coriander/coriander seed | 2013
caraway/caraway seed | 2005
cardamom | 2006
fennel seed | 2018
anise seed/aniseed | 2002
poppy seed | 2033
rum/vodka/gin/bourbon/whiskey/whisky/brandy/cognac/tequila | 14037 | cup=222
sherry/dry sherry/marsala/dry marsala/sherry wine/dry sherry wine/marsala wine/dry marsala wine | 14536 | cup=236
port/port wine/sweet sherry/sweet marsala | 14057 | cup=236
coffee liqueur/kahlua | 14414 | cup=278
ginger ale | 14136 | cup=244; each=1 can or bottle (12; pack=1 can or bottle (12 | diet|sugar.free|zero=>14143
club soda/soda water/seltzer | 14121 | cup=237; each=1 can or bottle (12; pack=1 can or bottle (12
lemon lime soda/7up/sprite | 14144 | cup=246; each=1 drink (12; pack=1 drink (12 | diet|sugar.free|zero=>14143
cola/coca cola/coke | 14148 | cup=246; each=1 can or bottle (12; pack=1 can or bottle (12 | diet|sugar.free|zero=>14416
root beer | 14157 | cup=246; each=1 can or bottle (12; pack=1 can or bottle (12 | diet|sugar.free|zero=>14143
`;

const dir = process.argv[2];
const rows = (f) => readFileSync(join(dir, f), 'latin1').split(/\r?\n/).filter(Boolean).map((l) => l.split('^').map((c) => c.replace(/~/g, '')));
const desc = new Map(rows('FOOD_DES.txt').map((r) => [r[0], r[2]]));
const nut = new Map(), weights = new Map();
for (const [id, n, v] of rows('NUT_DATA.txt')) if (['208', '204', '307', '203'].includes(n)) nut.set(`${id}/${n}`, +v);
for (const [id, , amt, m, g] of rows('WEIGHT.txt')) weights.set(id, [...(weights.get(id) || []), { t: `${amt} ${m}`, amt: +amt, g: +g }]);

const pad = (n) => String(n).trim().padStart(5, '0');
const per100 = (id) => {
  if (!desc.has(id)) throw new Error('No USDA food ' + id);
  return ['208', '204', '307', '203'].map((n) => { const v = nut.get(`${id}/${n}`); if (v === undefined) throw new Error(`${desc.get(id)} has no nutrient ${n}`); return v; });
};
function grams(id, want) {
  if (/^[\d.]+$/.test(want)) return +want;
  const w = (weights.get(id) || []).find((x) => x.t.startsWith(want));
  if (!w) throw new Error(`${desc.get(id)} has no measure "${want}"`);
  return +(w.g / w.amt).toFixed(2);
}
function cup(id) {
  for (const [re, k] of [[/^1 cup/, 1], [/^[\d.]+ cup/, 1], [/^[\d.]+ (tbsp|tablespoon)/, 16], [/^[\d.]+ (tsp|teaspoon)/, 48]]) {
    const w = (weights.get(id) || []).find((x) => re.test(x.t));
    if (w) return +(w.g / w.amt * k).toFixed(1);
  }
}
const out = [];
const seen = new Set();
for (const line of SPEC.trim().split('\n')) {
  // Split on " | " only, because variants use "|" inside their patterns.
  const [names, num, measures = '', ...v] = line.split(/\s\|(?=\s|$)/).map((s) => s.trim());
  const id = pad(num), f = { n: names.split('/'), usda: desc.get(id), p: per100(id) };
  for (const n of f.n) { if (seen.has(n)) throw new Error('Listed twice: ' + n); seen.add(n); }
  f.cup = cup(id);
  for (const m of measures.split(';').filter((x) => x.trim())) { const [k, ...x] = m.trim().split('='); if (x.join('=')) f[k] = grams(id, x.join('=')); }
  if (v.length) f.v = v.join(' | ').split(';').map((x) => { const i = x.lastIndexOf('=>'), vid = pad(x.slice(i + 2)); return [x.slice(0, i).trim(), per100(vid), desc.get(vid)]; });
  out.push(f);
}
writeFileSync(new URL('../src/lib/nutrition/foods.js', import.meta.url), `// Generated by scripts/build-foods.mjs from USDA SR28 (public domain). Don't edit by hand.
// n: names, usda: the USDA food used, p: [calories, fat g, sodium mg, protein g] per 100 g,
// cup/each/lg/sm/slice/leaf/bunch/pack: grams, can: share of a can's labeled weight left after draining, v: [pattern, p, usda] variants.
export const FOODS = [
${out.map((f) => '  ' + JSON.stringify(f)).join(',\n')},
];
`);
console.log(`${out.length} foods`);
