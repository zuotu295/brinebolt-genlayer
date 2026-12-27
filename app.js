import { createAccount, createClient, generatePrivateKey, isSuccessful } from 'genlayer-js'
import { studionet } from 'genlayer-js/chains'

const el = id => document.getElementById(id)
const address = '0xACa2E1114467e7cCe20d9826E855aB97c9A1876e'
el('address').value = address
el('address').readOnly = true
const slot = 'test:' + address
const secret = sessionStorage.getItem(slot) || generatePrivateKey()
sessionStorage.setItem(slot, secret)
const temporary = createAccount(secret)
let me = temporary.address.toLowerCase()
let client = createClient({ chain: studionet, account: temporary })
let provider, external = false, stale = false
const chainId = '0x' + studionet.id.toString(16)
window.addEventListener('eip6963:announceProvider', ({detail}) => {
  if (detail.info.rdns === 'io.metamask') provider = detail.provider
})
window.dispatchEvent(new Event('eip6963:requestProvider'))

function displayWallet() {
  el('wallet').textContent = (external ? 'MetaMask' : 'Temporary') + ' 路 ' + me
  el('connect').textContent = external ? 'Use temporary wallet' : 'Connect Wallet'
  el('load').textContent = pending() ? 'Resume' : 'Load my record'
}
async function accountOnChain(p) {
  const [owner] = await p.request({method:'eth_accounts'})
  if (!owner || Number(await p.request({method:'eth_chainId'})) !== studionet.id)
    throw Error('Connect MetaMask to GenLayer Studionet.')
  return owner.toLowerCase()
}
async function switchWallet() {
  if (external) return location.reload()
  const p = provider || window.ethereum?.providers?.find(x => x.isMetaMask)
    || (window.ethereum?.isMetaMask && window.ethereum)
  if (!p) throw Error('Install MetaMask or open this site in its browser.')
  await p.request({method:'eth_requestAccounts'})
  const switchChain = () => p.request({method:'wallet_switchEthereumChain',params:[{chainId}]})
  if (Number(await p.request({method:'eth_chainId'})) !== studionet.id) {
    try { await switchChain() }
    catch (err) {
      if (Number(err.code) !== 4902) throw err
      await p.request({method:'wallet_addEthereumChain', params:[{
        chainId, chainName:'GenLayer Studionet', nativeCurrency:studionet.nativeCurrency,
        rpcUrls:studionet.rpcUrls.default.http
      }]})
      if (Number(await p.request({method:'eth_chainId'})) !== studionet.id) await switchChain()
    }
  }
  // Grant account access for this chain, including newly added networks.
  await p.request({method:'wallet_requestPermissions',params:[{eth_accounts:{}}]})
  const selected = await accountOnChain(p)
  const guarded = {async request(args) {
    if (args.method === 'eth_sendTransaction' &&
        (stale || await accountOnChain(p) !== selected || args.params[0].from.toLowerCase() !== selected))
      throw Error('Account changed. Reconnect before signing.')
    return p.request(args)
  }}
  const next = createClient({chain:studionet, account:selected, provider:guarded})
  const data = await next.readContract({address,functionName:'inspect_record',args:[selected],stateStatus:'accepted'})
  if (await accountOnChain(p) !== selected) throw Error('Account changed. Retry connection.')
  client = next
  me = selected
  external = true
  displayWallet()
  render(JSON.parse(data), me)
  status('Connected 路 GenLayer Studionet')
  for (const event of ['accountsChanged','chainChanged','disconnect']) p.on(event, () => {
    stale = true
    el('connect').textContent = 'Reset wallet'
    status('Wallet changed. Reset and reconnect before writing.')
  })
}
let busy = false
const status = message => el('status').textContent = message
function bind(id, action) {
  el(id).onclick = async () => {
    if (busy) return
    busy = true
    document.querySelector('main').inert = true
    try { await action() }
    catch (error) { status(error.message.slice(0, 350) + (pending() ? ' · Use Resume to check the existing transaction.' : '')) }
    finally { busy = false; document.querySelector('main').inert = false }
  }
}
function line(text) {
  const node = document.createElement('article')
  node.textContent = text
  el('log').append(node)
}
function field(id) {
  const text = el(id).value.trim()
  if (text.length < 6) throw Error('Please enter at least six characters.')
  return text
}
async function load(key) {
  if (!/^(duel\/)?0x[0-9a-f]{40}$/i.test(key)) throw Error('Enter a valid page address.')
  status('Reading accepted state…')
  const result = await client.readContract({ address, functionName:'inspect_record', args:[key.toLowerCase()], stateStatus:'accepted' })
  render(JSON.parse(result), key)
  status('State loaded · ' + key)
}
const pendingKey = () => external ? slot + ':' + me + ':pending' : slot + ':pending'
const pending = () => JSON.parse(sessionStorage.getItem(pendingKey()))
async function settle() {
  const {hash, key} = pending()
  status('Waiting for validators · ' + hash)
  const receipt = await client.waitForTransactionReceipt({hash, waitUntil:'decided', interval:3000, retries:100})
  if (!isSuccessful(receipt)) {
    sessionStorage.removeItem(pendingKey())
    throw Error('No successful decision. Reload before retrying · ' + hash)
  }
  await load(key)
  sessionStorage.removeItem(pendingKey())
  el('load').textContent = 'Load my record'
  status('Accepted · ' + hash + ' · May still be appealed')
}
async function write(functionName, args, key = me) {
  if (pending()) return settle()
  if (stale) throw Error('Reset and reconnect your wallet.')
  if (!confirm('Publish on Studionet with ' + me + '? Never enter personal data.')) return
  status('Estimating Studionet fees…')
  const fees = await client.estimateTransactionFees({leaderTimeunitsAllocation:180n, validatorTimeunitsAllocation:180n})
  status('Broadcasting…')
  const hash = await client.writeContract({address, functionName, args, fees})
  sessionStorage.setItem(pendingKey(), JSON.stringify({hash, key}))
  el('load').textContent = 'Resume'
  await settle()
}
bind('load', () => pending() ? settle() : load(me))
if (pending()) el('load').textContent = 'Resume'
const tools = ['Wire hook','Wax plug','Pocket mirror','Cotton scarf','Steel spoon']
const goals = ['Lift a brass key through a narrow floor grate without moving the grate.',
 'Block a thumb-sized hull leak for ten minutes against inward water pressure.',
 'Signal a rescue boat 500 metres away at noon in clear sunlight.']
let run, selected, matchOwner
function render(data, key = me) {
  if (key.startsWith('duel/')) return showMatch(data, key.slice(5))
  matchOwner = ''
  el('board').textContent = ''
  el('entry').hidden = true
  run = {stage:0, used:[], log:[], status:'afloat', ...data}
  selected = tools.findIndex((_, i) => !run.used.includes(i))
  const over = run.status !== 'afloat'
  el('stage').textContent = '0' + Math.min(3,run.stage + 1) + ' / 03'
  el('headline').textContent = over ? run.status : ['Below deck','Hull breach','Last light'][run.stage]
  el('goal').textContent = over ? 'Crossing complete. Your log is below.' : goals[run.stage]
  el('kit').replaceChildren()
  tools.forEach((tool,i) => {
    const b = document.createElement('button')
    b.textContent = tool
    b.disabled = over || run.used.includes(i)
    b.classList.toggle('on',i === selected && !over)
    b.onclick = () => {
      el('kit').querySelector('.on')?.classList.remove('on')
      b.classList.add('on')
      selected = i
    }
    el('kit').append(b)
  })
  el('text').value = ''
  el('send').textContent = over ? 'Start another crossing' : 'Take a turn ↗'
  el('log').replaceChildren()
  run.log.forEach(([,tool,action,label], i) => line(label + ' · ' + tool + ' — ' + action + ' / ' + run.audit[i].join(' · ')))
}
bind('send', () => run.status === 'afloat'
  ? write('attempt',[run.log.length, selected, field('text')])
  : write('restart',[run.log.length]))
render({})
if (!pending() && sessionStorage.getItem(slot + ':played')) el('load').click()
sessionStorage.setItem(slot + ':played','1')

bind('connect', switchWallet)
displayWallet()

tools.forEach((name,i) => el('gear').add(new Option(name, i)))
function showMatch(m, owner) {
  matchOwner = owner
  el('owner').value = owner
  el('entry').hidden = true
  if (!m.goal) {
    el('board').textContent = 'No challenge here yet.'
    return
  }
  const participant = m.entries.some(e => e.player === me)
  const canEnter = !participant && me !== owner && !m.winner
  const canAppeal = participant && m.winner && m.winner !== me && !m.appeal
  el('board').textContent = [
    m.tool.toUpperCase() + ' · ' + m.goal,
    ...m.entries.map(e => e.points + ' pts · ' + e.player + ' — ' + e.action + ' / ' + e.facts.join(' · ')),
    m.winner ? 'Result · ' + m.winner : (2-m.entries.length) + ' open seats',
    m.appeal ? 'Appeal · ' + m.appeal.join(' · ') : ''
  ].join('\n\n')
  el('entry').hidden = !canEnter && !canAppeal
  el('enter').hidden = !canEnter
  el('appeal').hidden = !canAppeal
  el('plan').value = ''
  el('plan').placeholder = canEnter ? 'Describe your solution' : 'Explain the physical flaw'
}
bind('host', () => write('host',[field('mission'),Number(el('gear').value)],'duel/'+me))
bind('open', () => load('duel/'+field('owner').toLowerCase()))
for (const [id,method] of [['enter','compete'],['appeal','challenge']]) bind(id, () => {
  if (field('owner').toLowerCase() !== matchOwner) throw Error('Read this duel first.')
  return write(method,[matchOwner,field('plan')],'duel/'+matchOwner)
})
