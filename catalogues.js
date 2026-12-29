import anu from './data/anu.js'
import monash from './data/monash.js'
import unsw from './data/unsw.js'
import melb from './data/melb.js'
import monashDirectory from './data/monash-catalog.js'
import unswDirectory from './data/unsw-catalog.js'
import melbDirectory from './data/melb-catalog.js'
import {expand} from './catalogue.js'

export default {
  monash:expand(monash,monashDirectory),
  unsw:expand(unsw,unswDirectory),
  melb:expand(melb,melbDirectory),
  anu
}
