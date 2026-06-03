function brushTeeth() {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log('✅ 刷完牙了')
      resolve()
    }, 2000)
  })
}

function washFace() {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log('✅ 洗好脸了')
      resolve()
    }, 1000)
  })
}

function eatBreakfast() {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log('✅ 吃完早餐了')
      resolve()
    }, 1500)
  })
}

// ✅ 链式调用，扁平化
brushTeeth()
  .then(() => washFace())
  .then(() => eatBreakfast())
  .then(() => {
    console.log('🎉 全部完成，出门上班！')
  })