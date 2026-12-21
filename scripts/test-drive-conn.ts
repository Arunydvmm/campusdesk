import { testDriveConnection } from '../lib/services/google-drive.ts'
testDriveConnection().then(r => console.log(JSON.stringify(r, null, 2))).catch(e => console.log('ERR', e.message))
