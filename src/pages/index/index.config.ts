export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '小红书爆款分析',
      navigationBarBackgroundColor: '#FF2442',
      navigationBarTextStyle: 'white'
    })
  : {
      navigationBarTitleText: '小红书爆款分析',
      navigationBarBackgroundColor: '#FF2442',
      navigationBarTextStyle: 'white'
    }
