# Per-product 3D spec, read off each product's main photo (index = position in catalog.js)
import json
d = json.load(open('catalog.js', encoding='utf-8'))
H = {}
def s(i, hb, col, **k):
    k.update(hb=hb, col=col); H[i] = k
# headboards
s(13,'diag','Plush Silver'); s(14,'vch','Crush Black')
# storage boxes
s(15,'vch','Teddy Cream'); s(16,'vch','Plush Marine'); s(17,'vch','Naples Cream'); s(18,'vch','Plush Marine',front='vch')
s(19,'vch','Maurice Charcoal'); s(20,'diamond','Lusso Silver'); s(21,'diamond','Plush Green')
# pet beds
s(22,'curve','Plush Marine'); s(23,'plain','Lusso Mink'); s(24,'vch','Plush Silver'); s(25,'vch','Maurice Charcoal')
# wingbacks
s(32,'diamond','Teddy Cream',wing=1,hh=1.6,crystal=1)
s(33,'diamond','Plush Turmeric',wing=1,hh=1.5,fb='high',fbp='diamond',rail='diamond')
s(34,'vch','Plush Steel',wing=1,hh=1.5,rail='vch',fb='low')
s(35,'diamond','Marble Oatmeal',wing=1,hh=1.55)
s(41,'diamond','Teddy Cream',wing=1,hh=1.6,fb='high',fbp='diamond',rail='diamond')
s(42,'hch','Maurice Black',wing=1,hh=1.45,rail='hch')
s(44,'diamond','Naples Cream',wing=1,hh=1.45)
s(45,'diamond','Teddy Truffle',wing=1,hh=1.5,rail='diamond',fb='low',crystal=1)
s(46,'diag','Marble Oatmeal',wing=1,hh=1.55,fb='high',fbp='diag')
s(47,'vch','Plush Silver',wing=1,hh=1.45,fb='high',fbp='vch',rail='vch')
s(50,'diamond','Teddy Cream',wing=1,hh=1.5)
s(53,'fan','Maurice Charcoal',wing=1,hh=1.5,fb='high',fbp='vch',rail='vch')
s(57,'vch','Naples Cream',wing=1,hh=1.45,rail='vch')
s(109,'hch','Naples Cream',wing=1,hh=1.45,rail='vch')
# sleigh
s(38,'diamond','Naples Cream',base='legs',fb='sleigh',hh=1.3)
s(40,'diamond','Lusso Mink',base='legs',fb='sleigh',hh=1.35,legs='gold')
s(111,'diamond','Plush Marine',base='frame',rail='diamond',fb='low',hh=1.4)
s(112,'artdeco','Marble Oatmeal',base='frame',rail='vch',fb='high',fbp='puff',hh=1.6)
# ambassador
s(36,'diamond','Teddy Cream',base='ambassador',rail='diamond',fb='amb',hh=1.6,crystal=1)
s(37,'diamond','Crush Black',base='ambassador',rail='diamond',fb='amb',hh=1.6,crystal=1)
s(43,'diamond','Crush Silver',base='ambassador',rail='diamond',fb='amb',hh=1.45,lift=1)
s(56,'vch','Lusso Silver',base='ambassador',rail='vch',fb='amb',wing=1,hh=1.55)
s(113,'diamond','Naples Cream',base='ambassador',rail='diamond',fb='amb',hh=1.55)
# upholstered frames
s(39,'artdeco','Plush Steel',fb='high',fbp='vch',hh=1.55,fbh=.5)
s(48,'diamond','Teddy Cream',hh=1.4)
s(49,'diamond','Teddy Cream',hh=1.4)
s(51,'border','Naples Cream',hh=1.55)
s(52,'diamond','Teddy Cream',fb='high',fbp='diamond',fbh=.5,hh=1.35)
s(54,'vch','Plush Steel',fb='high',fbp='vch',fbh=.5,hh=1.35)
s(55,'vch','Teddy Cream',fb='high',fbp='vch',fbh=.5,hh=1.55)
s(58,'border','Naples Cream',fb='high',fbp='vch',fbh=.6,hh=1.5,trim=1)
s(59,'diamond','Crush Black',fb='high',fbp='diamond',fbh=.5,hh=1.35,crystal=1)
s(89,'vch','Plush Black',fb='high',fbp='vch',fbh=.55,hh=1.35)
s(90,'chev','Lusso Pink',fb='high',fbp='chev',fbh=.55,hh=1.35)
s(91,'diag','Lusso Blue',fb='high',fbp='diag',fbh=.55,hh=1.4)
s(92,'diag','Plush Marine',hh=1.35)
s(93,'curve','Teddy Cream',hh=1.3)
s(101,'vch','Teddy Truffle',fb='high',fbp='vch',fbh=.55,hh=1.4)
s(110,'hex','Crush Black',fb='high',fbp='hex',fbh=.6,hh=1.35,trim=1)
s(114,'grid','Plush Steel',fb='high',fbp='grid',fbh=.55,hh=1.4)
s(115,'puff','Lusso Blue',rail='puff',hh=1.3)
s(116,'hch','Plush Marine',rail='hch',hh=1.35)
# ottoman beds
s(87,'squares','Crush Black',rail='chev'); s(88,'curve','Teddy Cream'); s(100,'hch','Plush Steel')
s(102,'chev','Lusso Pink',rail='chev'); s(103,'diamond','Marble Oatmeal',rail='diamond'); s(104,'diamond','Plush Silver',rail='diamond')
# divans
s(94,'plain','Maurice Charcoal'); s(95,'grid','Marble Oatmeal',rail='grid'); s(96,'vch','Crush Silver'); s(97,'diamond','Marble Oatmeal')
s(98,'squares','Plush Steel'); s(99,'border','Lusso Silver',fb='high',fbp='plain',fbh=.45); s(105,'hch','Plush Steel')
s(106,'diamond','Plush Green'); s(107,'vch','Plush Marine'); s(108,'fan','Naples Cream')
out = {d[i]['s']: v for i, v in H.items()}
open('spec.json', 'w', encoding='utf-8').write(json.dumps(out, separators=(',', ':')))
print(len(out))
