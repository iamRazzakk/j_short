// import Busboy from 'busboy'
// import axios from 'axios'
// import { PassThrough } from 'stream'
// import { pipeline } from 'stream/promises'
// import config from '../../config'

// export const uploadVideoWithThumbnail = (req, res) => {

//     } catch (err) {
//       console.error('Upload error:', err.message)
//       res.status(500).json({
//         success: false,
//         message: 'Upload failed',
//         error: err.message
//       })
//     }
//   })

//   busboy.on('error', (err) => {
//     console.error('Busboy error:', err)
//     res.status(400).json({
//       success: false,
//       message: 'File parsing failed'
//     })
//   })

//   req.pipe(busboy)
// }
